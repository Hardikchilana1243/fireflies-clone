"""Tests for seed validation, idempotency, user data preservation, and rollback safety."""

from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db.session import create_db_engine, create_session_factory
from app.models import Meeting
from app.seeds.seed import SEED_KEY, collect_table_counts, run_seed

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _migrate_temp_db(db_path: Path) -> None:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")


def test_seed_inserts_eight_complete_valid_meetings(tmp_path: Path) -> None:
    db_path = tmp_path / "seed_full.db"
    _migrate_temp_db(db_path)

    engine = create_db_engine(f"sqlite:///{db_path}")
    factory = create_session_factory(engine)
    try:
        with factory() as session:
            report = run_seed(session)
            assert report.applied is True
            assert report.counts["meetings"] == 8
            assert report.counts["meeting_summaries"] == 8
            assert report.counts["seed_history"] == 1

            meetings = session.scalars(select(Meeting)).all()
            assert len(meetings) == 8

            for meeting in meetings:
                duration_ms = meeting.duration_seconds * 1000
                participant_ids = {p.id for p in meeting.participants}
                assert 3 <= len(participant_ids) <= 5
                assert len(meeting.transcript_segments) >= 35
                assert meeting.summary is not None
                assert meeting.summary.source == "seeded"
                assert 4 <= len(meeting.action_items) <= 6
                assert 3 <= len(meeting.chapters) <= 5
                assert 4 <= len(meeting.key_topics) <= 6

                for seg in meeting.transcript_segments:
                    assert seg.participant_id in participant_ids
                    assert 0 <= seg.start_ms < seg.end_ms <= duration_ms

                for item in meeting.action_items:
                    if item.assignee_id is not None:
                        assert item.assignee_id in participant_ids

            fk_violations = session.execute(text("PRAGMA foreign_key_check")).fetchall()
            assert fk_violations == []
    finally:
        engine.dispose()


def test_seed_idempotency_preserves_edits_deletions_and_manual_meetings(
    tmp_path: Path,
) -> None:
    db_path = tmp_path / "seed_idempotent.db"
    _migrate_temp_db(db_path)

    engine = create_db_engine(f"sqlite:///{db_path}")
    factory = create_session_factory(engine)
    try:
        # First seed
        with factory() as session:
            first_report = run_seed(session)
            assert first_report.applied is True
            initial_counts = first_report.counts

        # Second seed without changes -> no-op, zero duplicates
        with factory() as session:
            second_report = run_seed(session)
            assert second_report.applied is False
            assert second_report.counts == initial_counts

        # Edit one seeded meeting, delete another, and add a manual meeting
        with factory() as session:
            edited = session.scalar(
                select(Meeting).where(Meeting.title == "Engineering Weekly Standup")
            )
            deleted = session.scalar(
                select(Meeting).where(Meeting.title == "Marketing Strategy Review")
            )
            assert edited is not None and deleted is not None

            edited.title = "Engineering Weekly Standup (Edited)"
            deleted_id = deleted.id
            session.delete(deleted)

            manual = Meeting(
                title="Ad-Hoc Manual Sync",
                meeting_date=datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc),
                duration_seconds=120,
                source="manual",
            )
            session.add(manual)
            session.commit()
            edited_id = edited.id
            manual_id = manual.id

        # Third seed -> must not reset edited title, restore deleted meeting, or touch manual
        with factory() as session:
            third_report = run_seed(session)
            assert third_report.applied is False
            assert third_report.seed_key == SEED_KEY
    finally:
        engine.dispose()

    # Reopen engine from disk to verify persistence across independent connections
    reopened_engine = create_db_engine(f"sqlite:///{db_path}")
    reopened_factory = create_session_factory(reopened_engine)
    try:
        with reopened_factory() as session:
            persisted_edited = session.get(Meeting, edited_id)
            assert persisted_edited is not None
            assert persisted_edited.title == "Engineering Weekly Standup (Edited)"

            assert session.get(Meeting, deleted_id) is None
            assert (
                session.scalar(
                    select(Meeting).where(Meeting.title == "Marketing Strategy Review")
                )
                is None
            )

            persisted_manual = session.get(Meeting, manual_id)
            assert persisted_manual is not None
            assert persisted_manual.title == "Ad-Hoc Manual Sync"
            assert persisted_manual.source == "manual"

            counts = collect_table_counts(session)
            assert counts["meetings"] == 8  # 8 seeded - 1 deleted + 1 manual
            assert counts["seed_history"] == 1
    finally:
        reopened_engine.dispose()


def test_seed_rolls_back_atomically_on_injected_failure(tmp_path: Path) -> None:
    db_path = tmp_path / "seed_rollback.db"
    _migrate_temp_db(db_path)

    engine = create_db_engine(f"sqlite:///{db_path}")
    factory = create_session_factory(engine)

    def _boom(_session: Session) -> None:
        raise RuntimeError("Injected mid-transaction failure")

    try:
        with factory() as session:
            with pytest.raises(RuntimeError, match="Injected mid-transaction failure"):
                run_seed(session, before_commit_hook=_boom)

        with factory() as session:
            counts = collect_table_counts(session)
            assert all(count == 0 for count in counts.values())
    finally:
        engine.dispose()

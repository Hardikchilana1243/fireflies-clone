"""Comprehensive SQLAlchemy ORM and SQLite relational integrity tests."""

import warnings
from collections.abc import Generator
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest
from sqlalchemy import Engine, select, text
from sqlalchemy.exc import IntegrityError, SAWarning
from sqlalchemy.orm import Session, configure_mappers

import app.models  # noqa: F401 - ensures all models register with Base.metadata
from app.db.base import Base
from app.db.session import create_db_engine, create_session_factory
from app.models import (
    ActionItem,
    KeyTopic,
    Meeting,
    MeetingChapter,
    MeetingSummary,
    Participant,
    TranscriptSegment,
)

EXPECTED_TABLES = {
    "meetings",
    "participants",
    "transcript_segments",
    "meeting_summaries",
    "action_items",
    "meeting_chapters",
    "key_topics",
}


@pytest.fixture
def model_engine(tmp_path: Path) -> Generator[Engine, None, None]:
    """Create an isolated temporary SQLite database with all Phase 3 tables."""
    db_path = tmp_path / "models_test.db"
    test_engine = create_db_engine(f"sqlite:///{db_path}")
    Base.metadata.create_all(test_engine)
    try:
        yield test_engine
    finally:
        Base.metadata.drop_all(test_engine)
        test_engine.dispose()


@pytest.fixture
def db_session(model_engine: Engine) -> Generator[Session, None, None]:
    """Provide a synchronous SQLAlchemy Session bound to the temporary test database."""
    factory = create_session_factory(model_engine)
    with factory() as session:
        yield session


def _create_sample_meeting(
    session: Session,
    *,
    title: str = "Q4 Architecture Review",
    duration_seconds: int = 1800,
    source: str = "manual",
) -> Meeting:
    meeting = Meeting(
        title=title,
        description="Review backend and media sync milestones.",
        meeting_date=datetime(2026, 12, 12, 16, 0, tzinfo=timezone.utc),
        duration_seconds=duration_seconds,
        media_url="https://example.com/audio/review.mp3",
        media_type="audio",
        source=source,
    )
    session.add(meeting)
    session.flush()
    return meeting


def test_all_seven_tables_registered_and_mappers_clean() -> None:
    with warnings.catch_warnings(record=True) as captured:
        warnings.simplefilter("always", SAWarning)
        configure_mappers()

    sa_warnings = [w for w in captured if issubclass(w.category, SAWarning)]
    assert sa_warnings == []
    assert EXPECTED_TABLES.issubset(set(Base.metadata.tables.keys()))


def test_persist_and_retrieve_meeting_with_all_relationships(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    alice = Participant(meeting=meeting, name="Alice Chen", role="PM", avatar_color="#6366f1")
    bob = Participant(meeting=meeting, name="Bob Patel", email="bob@example.com")
    db_session.add_all([alice, bob])
    db_session.flush()

    seg2 = TranscriptSegment(
        meeting=meeting,
        participant=bob,
        start_ms=4500,
        end_ms=9200,
        text="SQLite foreign keys are enabled per connection.",
    )
    seg1 = TranscriptSegment(
        meeting=meeting,
        participant=alice,
        start_ms=0,
        end_ms=4500,
        text="Let's review the Phase 3 schema.",
    )
    summary = MeetingSummary(
        meeting=meeting,
        overview="Aligned on the seven-table SQLite schema.",
        notes="Composite foreign keys enforce same-meeting speaker integrity.",
        source="seeded",
    )
    task = ActionItem(
        meeting=meeting,
        assignee=bob,
        description="Prepare Alembic baseline in Phase 4.",
        due_date=date(2026, 12, 20),
    )
    chap2 = MeetingChapter(
        meeting=meeting,
        title="Action Plan",
        start_ms=900000,
        end_ms=1800000,
    )
    chap1 = MeetingChapter(
        meeting=meeting,
        title="Schema Walkthrough",
        description="Discussed core entities and constraints.",
        start_ms=0,
        end_ms=900000,
    )
    topic2 = KeyTopic(meeting=meeting, name="Cascade Deletion", position=1)
    topic1 = KeyTopic(meeting=meeting, name="SQLite Integrity", position=0)

    db_session.add_all([seg2, seg1, summary, task, chap2, chap1, topic2, topic1])
    db_session.commit()
    meeting_id = meeting.id
    db_session.expire_all()

    loaded = db_session.get(Meeting, meeting_id)
    assert loaded is not None
    assert loaded.title == "Q4 Architecture Review"
    assert loaded.duration_seconds == 1800
    assert loaded.source == "manual"
    assert len(loaded.participants) == 2
    assert [s.start_ms for s in loaded.transcript_segments] == [0, 4500]
    assert loaded.summary is not None
    assert loaded.summary.source == "seeded"
    assert len(loaded.action_items) == 1
    assert loaded.action_items[0].assignee is not None
    assert loaded.action_items[0].assignee.name == "Bob Patel"
    assert [c.title for c in loaded.chapters] == ["Schema Walkthrough", "Action Plan"]
    assert [t.name for t in loaded.key_topics] == ["SQLite Integrity", "Cascade Deletion"]


def test_multiple_participants_including_duplicate_names_allowed(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    p1 = Participant(meeting=meeting, name="Alex Kim", role="Frontend")
    p2 = Participant(meeting=meeting, name="Alex Kim", role="Backend")
    db_session.add_all([p1, p2])
    db_session.commit()

    participants = db_session.scalars(
        select(Participant).where(Participant.meeting_id == meeting.id)
    ).all()
    assert len(participants) == 2
    assert participants[0].id != participants[1].id
    assert participants[0].email is None


def test_transcript_chronological_ordering_and_overlapping_segments(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    p1 = Participant(meeting=meeting, name="Speaker 1")
    p2 = Participant(meeting=meeting, name="Speaker 2")
    db_session.add_all([p1, p2])
    db_session.flush()

    late = TranscriptSegment(meeting=meeting, participant=p1, start_ms=5000, end_ms=7000, text="Later")
    overlap_a = TranscriptSegment(
        meeting=meeting, participant=p1, start_ms=1000, end_ms=3500, text="First at 1000ms"
    )
    overlap_b = TranscriptSegment(
        meeting=meeting, participant=p2, start_ms=1000, end_ms=2500, text="Overlapping at 1000ms"
    )
    db_session.add_all([late, overlap_a, overlap_b])
    db_session.commit()
    db_session.expire_all()

    loaded = db_session.get(Meeting, meeting.id)
    assert loaded is not None
    assert [(s.start_ms, s.text) for s in loaded.transcript_segments] == [
        (1000, "First at 1000ms"),
        (1000, "Overlapping at 1000ms"),
        (5000, "Later"),
    ]


def test_negative_meeting_duration_and_invalid_enums_rejected(db_session: Session) -> None:
    bad_duration = Meeting(
        title="Bad Duration",
        meeting_date=datetime.now(timezone.utc),
        duration_seconds=-1,
        source="manual",
    )
    db_session.add(bad_duration)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    bad_source = Meeting(
        title="Bad Source",
        meeting_date=datetime.now(timezone.utc),
        duration_seconds=10,
        source="zoom_bot",
    )
    db_session.add(bad_source)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


@pytest.mark.parametrize(
    ("start_ms", "end_ms"),
    [
        (-10, 100),
        (500, 500),
        (500, 400),
    ],
)
def test_transcript_timestamp_constraints_enforced(
    db_session: Session, start_ms: int, end_ms: int
) -> None:
    meeting = _create_sample_meeting(db_session)
    speaker = Participant(meeting=meeting, name="Speaker")
    db_session.add(speaker)
    db_session.flush()

    bad_segment = TranscriptSegment(
        meeting=meeting,
        participant=speaker,
        start_ms=start_ms,
        end_ms=end_ms,
        text="Invalid timing",
    )
    db_session.add(bad_segment)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_cross_meeting_speaker_reference_rejected(db_session: Session) -> None:
    meeting_a = _create_sample_meeting(db_session, title="Meeting A")
    meeting_b = _create_sample_meeting(db_session, title="Meeting B")
    speaker_b = Participant(meeting=meeting_b, name="Bob")
    db_session.add(speaker_b)
    db_session.flush()

    cross_segment = TranscriptSegment(
        meeting_id=meeting_a.id,
        participant_id=speaker_b.id,
        start_ms=0,
        end_ms=1000,
        text="Cross-meeting speaker should fail",
    )
    db_session.add(cross_segment)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_cross_meeting_action_item_assignee_rejected(db_session: Session) -> None:
    meeting_a = _create_sample_meeting(db_session, title="Meeting A")
    meeting_b = _create_sample_meeting(db_session, title="Meeting B")
    assignee_b = Participant(meeting=meeting_b, name="Carol")
    db_session.add(assignee_b)
    db_session.flush()

    cross_task = ActionItem(
        meeting_id=meeting_a.id,
        assignee_id=assignee_b.id,
        description="Should fail same-meeting FK check",
    )
    db_session.add(cross_task)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_unassigned_action_item_and_completion_consistency(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    task = ActionItem(meeting=meeting, assignee=None, description="Unassigned task")
    db_session.add(task)
    db_session.commit()
    assert task.assignee_id is None
    assert task.is_completed is False
    assert task.completed_at is None

    # Completing with timestamp succeeds
    task.is_completed = True
    task.completed_at = datetime.now(timezone.utc)
    db_session.commit()

    # Completed without timestamp fails DB constraint
    bad_completed = ActionItem(
        meeting=meeting,
        description="Missing completed_at",
        is_completed=True,
        completed_at=None,
    )
    db_session.add(bad_completed)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Incomplete with stale timestamp fails DB constraint
    bad_open = ActionItem(
        meeting=meeting,
        description="Stale completed_at",
        is_completed=False,
        completed_at=datetime.now(timezone.utc),
    )
    db_session.add(bad_open)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_duplicate_summary_for_meeting_rejected(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    s1 = MeetingSummary(meeting=meeting, overview="First", notes="", source="manual")
    db_session.add(s1)
    db_session.commit()

    s2 = MeetingSummary(meeting_id=meeting.id, overview="Second", notes="", source="manual")
    db_session.add(s2)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_blank_required_fields_rejected(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    participant = Participant(meeting=meeting, name="Valid Name")
    db_session.add(participant)
    db_session.commit()
    meeting_id = meeting.id
    participant_id = participant.id

    builders = [
        lambda: Meeting(title="   ", meeting_date=datetime.now(timezone.utc), duration_seconds=0),
        lambda: Participant(meeting_id=meeting_id, name="  \t "),
        lambda: TranscriptSegment(
            meeting_id=meeting_id,
            participant_id=participant_id,
            start_ms=0,
            end_ms=500,
            text="   ",
        ),
        lambda: ActionItem(meeting_id=meeting_id, description=" \n "),
        lambda: MeetingChapter(meeting_id=meeting_id, title="   ", start_ms=0),
        lambda: KeyTopic(meeting_id=meeting_id, name="   ", position=0),
    ]
    for build_invalid in builders:
        db_session.add(build_invalid())
        with pytest.raises(IntegrityError):
            db_session.commit()
        db_session.rollback()


def test_chapter_timestamp_constraints_enforced(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    open_ended = MeetingChapter(meeting=meeting, title="Open Ended", start_ms=1000, end_ms=None)
    db_session.add(open_ended)
    db_session.commit()

    for start_ms, end_ms in [(-1, 500), (1000, 1000), (1000, 900)]:
        bad_chapter = MeetingChapter(
            meeting=meeting, title="Invalid", start_ms=start_ms, end_ms=end_ms
        )
        db_session.add(bad_chapter)
        with pytest.raises(IntegrityError):
            db_session.commit()
        db_session.rollback()


def test_key_topic_ordering_and_per_meeting_uniqueness(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    t_second = KeyTopic(meeting=meeting, name="Rollout", position=2)
    t_first = KeyTopic(meeting=meeting, name="Architecture", position=0)
    db_session.add_all([t_second, t_first])
    db_session.commit()
    db_session.expire_all()

    loaded = db_session.get(Meeting, meeting.id)
    assert loaded is not None
    assert [t.name for t in loaded.key_topics] == ["Architecture", "Rollout"]

    duplicate = KeyTopic(meeting=meeting, name="Architecture", position=3)
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def _populate_full_meeting(session: Session, title: str) -> Meeting:
    meeting = _create_sample_meeting(session, title=title)
    p = Participant(meeting=meeting, name=f"Host for {title}")
    seg = TranscriptSegment(meeting=meeting, participant=p, start_ms=0, end_ms=1500, text="Intro")
    summary = MeetingSummary(meeting=meeting, overview="Summary", notes="Notes", source="mocked")
    task = ActionItem(meeting=meeting, assignee=p, description="Follow up")
    chap = MeetingChapter(meeting=meeting, title="Opening", start_ms=0, end_ms=1500)
    topic = KeyTopic(meeting=meeting, name="Kickoff", position=0)
    session.add_all([p, seg, summary, task, chap, topic])
    session.commit()
    return meeting


def test_orm_meeting_deletion_cascades_without_affecting_other_meetings(
    db_session: Session,
) -> None:
    meeting_a = _populate_full_meeting(db_session, "Meeting A")
    meeting_b = _populate_full_meeting(db_session, "Meeting B")
    meeting_a_id = meeting_a.id
    meeting_b_id = meeting_b.id

    # Simulate partial relationship loading (only participants loaded) before ORM delete
    db_session.expire_all()
    loaded_a = db_session.get(Meeting, meeting_a_id)
    assert loaded_a is not None
    assert len(loaded_a.participants) == 1
    db_session.delete(loaded_a)
    db_session.commit()

    assert db_session.get(Meeting, meeting_a_id) is None
    for table_name in EXPECTED_TABLES - {"meetings"}:
        remaining_a = db_session.execute(
            text(f"SELECT COUNT(*) FROM {table_name} WHERE meeting_id = :mid"),
            {"mid": meeting_a_id},
        ).scalar_one()
        remaining_b = db_session.execute(
            text(f"SELECT COUNT(*) FROM {table_name} WHERE meeting_id = :mid"),
            {"mid": meeting_b_id},
        ).scalar_one()
        assert remaining_a == 0
        assert remaining_b == 1


def test_direct_sql_meeting_deletion_cascades_cleanly(db_session: Session) -> None:
    meeting_a = _populate_full_meeting(db_session, "SQL Delete Target")
    meeting_b = _populate_full_meeting(db_session, "Preserved Meeting")

    db_session.execute(text("DELETE FROM meetings WHERE id = :mid"), {"mid": meeting_a.id})
    db_session.commit()

    for table_name in EXPECTED_TABLES - {"meetings"}:
        cnt_a = db_session.execute(
            text(f"SELECT COUNT(*) FROM {table_name} WHERE meeting_id = :mid"),
            {"mid": meeting_a.id},
        ).scalar_one()
        cnt_b = db_session.execute(
            text(f"SELECT COUNT(*) FROM {table_name} WHERE meeting_id = :mid"),
            {"mid": meeting_b.id},
        ).scalar_one()
        assert cnt_a == 0
        assert cnt_b == 1


def test_participant_deletion_integrity_policy(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    speaker = Participant(meeting=meeting, name="Speaker")
    assignee_only = Participant(meeting=meeting, name="Assignee Only")
    db_session.add_all([speaker, assignee_only])
    db_session.flush()

    seg = TranscriptSegment(
        meeting=meeting, participant=speaker, start_ms=0, end_ms=1000, text="Spoken line"
    )
    task = ActionItem(meeting=meeting, assignee=assignee_only, description="Review PR")
    db_session.add_all([seg, task])
    db_session.commit()

    # Referenced speaker cannot be deleted
    db_session.delete(speaker)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Referenced assignee cannot be deleted while assigned
    db_session.delete(assignee_only)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Explicitly unassigning action item permits safe removal without affecting meeting_id
    task_refreshed = db_session.get(ActionItem, task.id)
    assignee_refreshed = db_session.get(Participant, assignee_only.id)
    assert task_refreshed is not None and assignee_refreshed is not None
    task_refreshed.assignee = None
    db_session.commit()
    assert task_refreshed.meeting_id == meeting.id
    assert task_refreshed.assignee_id is None

    db_session.delete(assignee_refreshed)
    db_session.commit()
    assert db_session.get(Participant, assignee_only.id) is None
    assert db_session.get(Meeting, meeting.id) is not None


def test_invalid_foreign_keys_rejected(db_session: Session) -> None:
    orphan_participant = Participant(meeting_id=999999, name="Ghost")
    db_session.add(orphan_participant)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    orphan_summary = MeetingSummary(meeting_id=999999, overview="Ghost", notes="", source="manual")
    db_session.add(orphan_summary)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_audit_timestamps_populated_and_updated_at_refreshed(db_session: Session) -> None:
    meeting = _create_sample_meeting(db_session)
    db_session.commit()

    assert meeting.created_at is not None
    assert meeting.updated_at is not None

    past_time = datetime.now(timezone.utc) - timedelta(minutes=5)
    db_session.execute(
        text("UPDATE meetings SET updated_at = :ts WHERE id = :mid"),
        {"ts": past_time.isoformat(sep=" "), "mid": meeting.id},
    )
    db_session.commit()
    db_session.refresh(meeting)
    previous_updated_at = meeting.updated_at

    meeting.title = "Updated Title"
    db_session.commit()
    db_session.refresh(meeting)
    assert meeting.updated_at > previous_updated_at

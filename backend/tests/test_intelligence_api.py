"""Integration tests for intelligence import pipeline, topics, chapters, and regeneration."""

from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import (
    ActionItem,
    KeyTopic,
    Meeting,
    MeetingChapter,
    MeetingSummary,
    Participant,
    TranscriptSegment,
)
from app.seeds.seed import run_seed
from app.services.transcript_service import import_meeting_from_text

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def intel_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine, Path], None, None]:
    """Provide a migrated, seeded temporary SQLite DB and wired TestClient."""
    db_path = tmp_path / "intelligence_api_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    with session_factory() as session:
        assert run_seed(session).applied is True

    app = create_app(
        settings=Settings(
            _env_file=None,
            DATABASE_URL=f"sqlite:///{db_path}",
            CORS_ORIGINS=["http://localhost:3000"],
            LOG_LEVEL="INFO",
        )
    )

    def _override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as client:
            yield client, session_factory, engine, db_path
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_paste_txt_and_vtt_imports_generate_and_persist_intelligence(
    intel_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, db_path = intel_api_env

    sample_transcript = (
        "[00:00] Alex: Welcome everyone to the Q1 database review.\n"
        "[00:05] Sarah: We agreed to prioritize SQLite query performance and transcript search.\n"
        "[00:12] Alex: I will benchmark the transcript search queries by Friday.\n"
        "[00:18] Sarah: I will update the design tokens tomorrow.\n"
        "[00:25] Alex: We need to schedule a customer onboarding walkthrough.\n"
    )

    r_paste = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Q1 Database Review",
            "meeting_date": "2026-12-14T10:00:00Z",
            "transcript_text": sample_transcript,
        },
    )
    assert r_paste.status_code == 201
    pasted = r_paste.json()
    assert pasted["summary"] is not None
    assert pasted["summary"]["source"] == "heuristic"
    assert "## Key Discussion Points" in pasted["summary"]["notes"]
    assert "## Decisions Made" in pasted["summary"]["notes"]
    assert len(pasted["action_items"]) == 3
    assert len(pasted["key_topics"]) >= 1
    assert len(pasted["chapters"]) >= 1

    r_txt = client.post(
        "/api/v1/meetings/import/file",
        data={"title": "Uploaded TXT Review", "meeting_date": "2026-12-14T11:00:00Z"},
        files={"file": ("review.txt", sample_transcript.encode("utf-8"), "text/plain")},
    )
    assert r_txt.status_code == 201
    assert r_txt.json()["summary"]["source"] == "heuristic"
    assert len(r_txt.json()["action_items"]) == 3

    vtt_bytes = (
        b"WEBVTT\n\n"
        b"00:00:00.000 --> 00:00:05.000\n"
        b"<v Alex>We agreed to finalize the VTT upload checks.</v>\n\n"
        b"00:00:05.000 --> 00:00:10.000\n"
        b"<v Sarah>I will write the VTT integration tests tomorrow.</v>\n"
    )
    r_vtt = client.post(
        "/api/v1/meetings/import/file",
        data={"title": "Uploaded VTT Review", "meeting_date": "2026-12-14T12:00:00Z"},
        files={"file": ("review.vtt", vtt_bytes, "text/vtt")},
    )
    assert r_vtt.status_code == 201
    assert r_vtt.json()["summary"]["source"] == "heuristic"
    assert len(r_vtt.json()["action_items"]) == 1

    # Verify persistence across an independent reopened engine
    reopened = create_db_engine(f"sqlite:///{db_path}")
    reopened_factory = create_session_factory(reopened)
    try:
        with reopened_factory() as session:
            persisted = session.get(Meeting, pasted["id"])
            assert persisted is not None
            assert persisted.summary is not None
            assert len(persisted.action_items) == 3
            assert len(persisted.key_topics) >= 1
            assert len(persisted.chapters) >= 1
    finally:
        reopened.dispose()


def test_import_rollback_on_intelligence_persistence_failure(
    intel_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    _, session_factory, _, _ = intel_api_env

    with session_factory() as session:
        before_meetings = session.scalar(select(func.count()).select_from(Meeting))
        before_summaries = session.scalar(select(func.count()).select_from(MeetingSummary))
        before_tasks = session.scalar(select(func.count()).select_from(ActionItem))
        before_topics = session.scalar(select(func.count()).select_from(KeyTopic))
        before_chapters = session.scalar(select(func.count()).select_from(MeetingChapter))
        before_segments = session.scalar(select(func.count()).select_from(TranscriptSegment))
        before_participants = session.scalar(select(func.count()).select_from(Participant))

        def _boom(_session: Session) -> None:
            raise RuntimeError("Injected intelligence failure")

        with pytest.raises(RuntimeError, match="Injected intelligence failure"):
            import_meeting_from_text(
                session,
                title="Atomic Rollback Meeting",
                description=None,
                meeting_date=datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc),
                transcript_text="[00:00] Alex: I will ship the release tomorrow.",
                before_commit_hook=_boom,
            )

        assert session.scalar(select(func.count()).select_from(Meeting)) == before_meetings
        assert session.scalar(select(func.count()).select_from(MeetingSummary)) == before_summaries
        assert session.scalar(select(func.count()).select_from(ActionItem)) == before_tasks
        assert session.scalar(select(func.count()).select_from(KeyTopic)) == before_topics
        assert session.scalar(select(func.count()).select_from(MeetingChapter)) == before_chapters
        assert session.scalar(select(func.count()).select_from(TranscriptSegment)) == before_segments
        assert session.scalar(select(func.count()).select_from(Participant)) == before_participants


def test_topics_and_chapters_crud_and_cross_meeting_isolation(
    intel_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = intel_api_env

    m_a = client.post(
        "/api/v1/meetings",
        json={
            "title": "Topics & Chapters Target",
            "meeting_date": "2026-12-14T10:00:00Z",
            "duration_seconds": 120,
        },
    ).json()
    m_b = client.post(
        "/api/v1/meetings",
        json={
            "title": "Other Meeting",
            "meeting_date": "2026-12-14T11:00:00Z",
            "duration_seconds": 120,
        },
    ).json()

    # Topics CRUD
    t1 = client.post(
        f"/api/v1/meetings/{m_a['id']}/topics",
        json={"name": "API Latency", "description": "P95 goals", "position": 1},
    )
    assert t1.status_code == 201
    t2 = client.post(
        f"/api/v1/meetings/{m_a['id']}/topics",
        json={"name": "SQLite Indexes", "position": 0},
    )
    assert t2.status_code == 201

    # Duplicate topic name rejected (409)
    assert (
        client.post(
            f"/api/v1/meetings/{m_a['id']}/topics",
            json={"name": "api latency"},
        ).status_code
        == 409
    )

    listed_topics = client.get(f"/api/v1/meetings/{m_a['id']}/topics").json()
    assert [t["name"] for t in listed_topics] == ["SQLite Indexes", "API Latency"]

    # Cross-meeting topic PATCH/DELETE rejected (404)
    t1_id = t1.json()["id"]
    assert (
        client.patch(
            f"/api/v1/meetings/{m_b['id']}/topics/{t1_id}",
            json={"name": "Hijack"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/meetings/{m_b['id']}/topics/{t1_id}").status_code == 404

    assert (
        client.patch(
            f"/api/v1/meetings/{m_a['id']}/topics/{t1_id}",
            json={"description": "Updated P95 goal", "position": 0},
        ).status_code
        == 200
    )
    assert client.delete(f"/api/v1/meetings/{m_a['id']}/topics/{t1_id}").status_code == 204

    # Chapters CRUD
    c1 = client.post(
        f"/api/v1/meetings/{m_a['id']}/chapters",
        json={"title": "Wrap Up", "start_ms": 60_000, "end_ms": 110_000},
    )
    assert c1.status_code == 201
    c2 = client.post(
        f"/api/v1/meetings/{m_a['id']}/chapters",
        json={"title": "Intro", "start_ms": 0, "end_ms": 60_000},
    )
    assert c2.status_code == 201

    # Duration bounds & invalid end_ms rejected (422)
    assert (
        client.post(
            f"/api/v1/meetings/{m_a['id']}/chapters",
            json={"title": "Too Late", "start_ms": 100_000, "end_ms": 125_000},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/meetings/{m_a['id']}/chapters",
            json={"title": "Bad Range", "start_ms": 5000, "end_ms": 4000},
        ).status_code
        == 422
    )

    listed_chapters = client.get(f"/api/v1/meetings/{m_a['id']}/chapters").json()
    assert [c["title"] for c in listed_chapters] == ["Intro", "Wrap Up"]

    c1_id = c1.json()["id"]
    assert (
        client.patch(
            f"/api/v1/meetings/{m_b['id']}/chapters/{c1_id}",
            json={"title": "Hijack"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/meetings/{m_b['id']}/chapters/{c1_id}").status_code == 404
    assert (
        client.patch(
            f"/api/v1/meetings/{m_a['id']}/chapters/{c1_id}",
            json={"title": "Action Items & Wrap Up"},
        ).status_code
        == 200
    )
    assert client.delete(f"/api/v1/meetings/{m_a['id']}/chapters/{c1_id}").status_code == 204


def test_regeneration_requires_confirmation_and_preserves_action_items_and_seeds(
    intel_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, session_factory, _, _ = intel_api_env

    # Metadata-only meeting without transcript -> 422
    empty = client.post(
        "/api/v1/meetings",
        json={"title": "No Transcript Yet", "meeting_date": "2026-12-14T09:00:00Z"},
    ).json()
    assert (
        client.post(
            f"/api/v1/meetings/{empty['id']}/intelligence/regenerate",
            json={"confirm_overwrite": True},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/meetings/999999/intelligence/regenerate",
            json={"confirm_overwrite": True},
        ).status_code
        == 404
    )

    imported = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Regeneration Test Meeting",
            "meeting_date": "2026-12-14T10:00:00Z",
            "transcript_text": (
                "[00:00] Alex: I will prepare the release checklist.\n"
                "[00:06] Sarah: We agreed to launch beta on Monday.\n"
            ),
        },
    ).json()
    m_id = imported["id"]
    existing_task = imported["action_items"][0]

    # Mark existing action item completed & manually edit summary
    with session_factory() as session:
        db_task = session.get(ActionItem, existing_task["id"])
        assert db_task is not None
        db_task.description = "Manually edited completed checklist task"
        db_task.is_completed = True
        db_task.completed_at = datetime(2026, 12, 14, 12, 0, tzinfo=timezone.utc)
        session.commit()

    client.patch(
        f"/api/v1/meetings/{m_id}/summary",
        json={"overview": "Manual overview before regen"},
    )

    # Without confirm_overwrite=true -> 409 Conflict
    r_no_confirm = client.post(
        f"/api/v1/meetings/{m_id}/intelligence/regenerate",
        json={"confirm_overwrite": False},
    )
    assert r_no_confirm.status_code == 409

    # Add a new transcript segment with a new commitment, verify auto-regeneration did NOT fire
    alex_id = imported["participants"][0]["id"]
    client.patch(f"/api/v1/meetings/{m_id}", json={"duration_seconds": 30})
    client.post(
        f"/api/v1/meetings/{m_id}/transcript",
        json={
            "participant_id": alex_id,
            "start_ms": 15000,
            "end_ms": 22000,
            "text": "I will send the security audit notes tomorrow.",
        },
    )
    assert client.get(f"/api/v1/meetings/{m_id}/summary").json()["source"] == "manual"

    # Regenerate with confirm_overwrite=true and opt-in include_new_action_items=true
    r_regen = client.post(
        f"/api/v1/meetings/{m_id}/intelligence/regenerate",
        json={"confirm_overwrite": True, "include_new_action_items": True},
    )
    assert r_regen.status_code == 200
    after = r_regen.json()
    assert after["summary"]["source"] == "heuristic"
    assert "security audit" in after["summary"]["notes"].lower()

    # Existing task must keep its manual description & completed state
    preserved_task = next(t for t in after["action_items"] if t["id"] == existing_task["id"])
    assert preserved_task["description"] == "Manually edited completed checklist task"
    assert preserved_task["is_completed"] is True
    assert preserved_task["completed_at"] is not None

    # New task was appended
    assert any("security audit" in t["description"].lower() for t in after["action_items"])

    # Original 8 seeded meetings remain untouched with source='seeded'
    with session_factory() as session:
        seeded_summaries = session.scalars(
            select(MeetingSummary)
            .join(Meeting)
            .where(Meeting.source == "seeded")
        ).all()
        assert len(seeded_summaries) == 8
        assert all(s.source == "seeded" for s in seeded_summaries)

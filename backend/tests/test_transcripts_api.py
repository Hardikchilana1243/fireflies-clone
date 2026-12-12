"""Integration tests for transcript retrieval, literal search, and segment CRUD APIs."""

from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import MeetingSummary

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def transcript_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine], None, None]:
    """Provide an isolated migrated SQLite DB and TestClient with two meetings."""
    db_path = tmp_path / "transcript_crud_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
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
            yield client, session_factory, engine
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_list_transcript_chronological_empty_search_and_404(
    transcript_api_env: tuple[TestClient, sessionmaker[Session], Engine],
) -> None:
    client, _, _ = transcript_api_env

    # Empty meeting returns []
    empty_meeting = client.post(
        "/api/v1/meetings",
        json={"title": "Empty Transcript", "meeting_date": "2026-12-12T09:00:00Z"},
    ).json()
    r_empty = client.get(f"/api/v1/meetings/{empty_meeting['id']}/transcript")
    assert r_empty.status_code == 200
    assert r_empty.json() == []

    # Missing meeting returns 404
    assert client.get("/api/v1/meetings/999999/transcript").status_code == 404

    # Imported meeting returns chronological segments and supports literal search
    imported = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Roadmap Sync",
            "meeting_date": "2026-12-12T10:00:00Z",
            "transcript_text": (
                "[00:00] Alex: Welcome to the roadmap sync.\n"
                "[00:06] Sarah: Backend APIs are 100% ready.\n"
                "[00:12] Alex: Let's review the Q1 roadmap items.\n"
            ),
        },
    ).json()

    r_all = client.get(f"/api/v1/meetings/{imported['id']}/transcript")
    assert r_all.status_code == 200
    segs = r_all.json()
    assert [s["start_ms"] for s in segs] == [0, 6000, 12000]
    assert segs[0]["speaker"]["name"] == "Alex"

    r_search = client.get(
        f"/api/v1/meetings/{imported['id']}/transcript",
        params={"search": "ROADMAP"},
    )
    assert r_search.status_code == 200
    assert len(r_search.json()) == 2

    # '%' must match literally (only the segment containing '100%')
    r_pct = client.get(
        f"/api/v1/meetings/{imported['id']}/transcript",
        params={"search": "%"},
    )
    assert r_pct.status_code == 200
    assert len(r_pct.json()) == 1
    assert "100%" in r_pct.json()[0]["text"]


def test_transcript_segment_crud_bounds_cross_meeting_and_summary_preservation(
    transcript_api_env: tuple[TestClient, sessionmaker[Session], Engine],
) -> None:
    client, session_factory, _ = transcript_api_env

    meeting_a = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Meeting A",
            "meeting_date": "2026-12-12T10:00:00Z",
            "transcript_text": (
                "[00:00] Alex: First utterance.\n"
                "[00:05] Sarah: Second utterance.\n"
            ),
        },
    ).json()
    meeting_b = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Meeting B",
            "meeting_date": "2026-12-12T11:00:00Z",
            "transcript_text": "[00:00] Jordan: Other meeting line.\n",
        },
    ).json()

    # Attach a summary to Meeting A to verify segment mutations do not wipe summaries
    with session_factory() as session:
        session.add(
            MeetingSummary(
                meeting_id=meeting_a["id"],
                overview="Existing overview",
                notes="Existing notes",
                source="manual",
            )
        )
        session.commit()

    alex_id = next(p["id"] for p in meeting_a["participants"] if p["name"] == "Alex")
    sarah_id = next(p["id"] for p in meeting_a["participants"] if p["name"] == "Sarah")
    jordan_id = meeting_b["participants"][0]["id"]
    seg1_id = meeting_a["transcript_segments"][0]["id"]
    seg2_id = meeting_a["transcript_segments"][1]["id"]
    seg_b_id = meeting_b["transcript_segments"][0]["id"]
    duration_ms = meeting_a["duration_seconds"] * 1000

    # 1. Add segment exceeding duration_seconds fails with 422
    r_over = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/transcript",
        json={
            "participant_id": alex_id,
            "start_ms": duration_ms - 500,
            "end_ms": duration_ms + 2000,
            "text": "Too late for current duration.",
        },
    )
    assert r_over.status_code == 422

    # Extend meeting duration, then adding segment succeeds
    assert (
        client.patch(
            f"/api/v1/meetings/{meeting_a['id']}",
            json={"duration_seconds": meeting_a["duration_seconds"] + 10},
        ).status_code
        == 200
    )
    r_add = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/transcript",
        json={
            "participant_id": alex_id,
            "start_ms": duration_ms,
            "end_ms": duration_ms + 2000,
            "text": "Added closing line.",
        },
    )
    assert r_add.status_code == 201
    added_seg = r_add.json()
    assert added_seg["speaker"]["name"] == "Alex"

    # 2. Cross-meeting speaker reference rejected with 409
    r_cross_speaker = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/transcript",
        json={
            "participant_id": jordan_id,
            "start_ms": 1000,
            "end_ms": 2000,
            "text": "Wrong meeting speaker.",
        },
    )
    assert r_cross_speaker.status_code == 409

    # 3. Edit segment text, timestamps, and same-meeting speaker
    r_patch = client.patch(
        f"/api/v1/meetings/{meeting_a['id']}/transcript/{seg1_id}",
        json={
            "participant_id": sarah_id,
            "start_ms": 500,
            "end_ms": 4500,
            "text": "Edited first utterance.",
        },
    )
    assert r_patch.status_code == 200
    patched = r_patch.json()
    assert patched["speaker"]["id"] == sarah_id
    assert patched["start_ms"] == 500
    assert patched["end_ms"] == 4500
    assert patched["text"] == "Edited first utterance."

    # 4. Invalid timestamp range on PATCH (end <= start) -> 422
    assert (
        client.patch(
            f"/api/v1/meetings/{meeting_a['id']}/transcript/{seg1_id}",
            json={"start_ms": 5000, "end_ms": 4000},
        ).status_code
        == 422
    )

    # 5. Cross-meeting segment access rejected with 404
    assert (
        client.patch(
            f"/api/v1/meetings/{meeting_a['id']}/transcript/{seg_b_id}",
            json={"text": "Tamper"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/meetings/{meeting_a['id']}/transcript/{seg_b_id}"
        ).status_code
        == 404
    )

    # 6. Delete segment preserves participants, other segments, and existing summary
    r_del = client.delete(f"/api/v1/meetings/{meeting_a['id']}/transcript/{seg2_id}")
    assert r_del.status_code == 204

    detail_after = client.get(f"/api/v1/meetings/{meeting_a['id']}").json()
    assert len(detail_after["participants"]) == 2
    assert [s["id"] for s in detail_after["transcript_segments"]] == [seg1_id, added_seg["id"]]
    assert detail_after["summary"] is not None
    assert detail_after["summary"]["overview"] == "Existing overview"

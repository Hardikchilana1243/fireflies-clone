"""Phase 9 audit tests: participant policy, seed filtering, and ASGI body limits."""

import asyncio
from collections.abc import AsyncIterator, Generator
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import ActionItem, Participant
from app.parsers import MAX_TRANSCRIPT_CHARS
from app.seeds.seed import run_seed

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def seeded_audit_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Settings], None, None]:
    db_path = tmp_path / "audit_seeded.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    with session_factory() as seed_session:
        assert run_seed(seed_session).applied is True

    settings = Settings(
        _env_file=None,
        DATABASE_URL=f"sqlite:///{db_path}",
        CORS_ORIGINS=["http://localhost:3000"],
        LOG_LEVEL="INFO",
    )
    app = create_app(settings=settings)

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
            yield client, session_factory, settings
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_participant_deletion_policy_api_vs_raw_db(
    seeded_audit_env: tuple[TestClient, sessionmaker[Session], Settings],
) -> None:
    """Verify API unassigns task-only participants safely, blocks speakers, and preserves DB FK."""
    client, session_factory, _ = seeded_audit_env

    # Create meeting with 3 participants: speaker, task-only assignee, and unreferenced
    m_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "Participant Removal Policy Audit",
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_seconds": 120,
            "participants": [
                {"name": "Speaker Alice"},
                {"name": "Assignee Bob"},
                {"name": "Silent Carol"},
            ],
        },
    )
    assert m_resp.status_code == 201
    meeting = m_resp.json()
    mid = meeting["id"]
    alice_id, bob_id, carol_id = (p["id"] for p in meeting["participants"])

    # Reference Alice in a transcript segment
    assert (
        client.post(
            f"/api/v1/meetings/{mid}/transcript",
            json={"participant_id": alice_id, "start_ms": 0, "end_ms": 5000, "text": "Opening statement."},
        ).status_code
        == 201
    )

    # Reference Bob in an action item only
    task_resp = client.post(
        f"/api/v1/meetings/{mid}/action-items",
        json={"description": "Bob's isolated task", "assignee_id": bob_id},
    )
    assert task_resp.status_code == 201
    task_id = task_resp.json()["id"]

    # Raw DB DELETE of Bob must fail due to fk_action_items_meeting_assignee ON DELETE NO ACTION
    with session_factory() as db:
        bob_row = db.get(Participant, bob_id)
        assert bob_row is not None
        db.delete(bob_row)
        with pytest.raises(IntegrityError):
            db.flush()
        db.rollback()

    # Case 1: Attempting to remove Speaker Alice via PATCH returns 409 Conflict
    blocked_resp = client.patch(
        f"/api/v1/meetings/{mid}",
        json={"participants": [{"id": bob_id}, {"id": carol_id}]},
    )
    assert blocked_resp.status_code == 409

    # Case 2 & 3: Removing task-only Assignee Bob and unreferenced Silent Carol via PATCH succeeds,
    # unassigning Bob's task cleanly without deleting the action item
    remove_resp = client.patch(
        f"/api/v1/meetings/{mid}",
        json={"participants": [{"id": alice_id}]},
    )
    assert remove_resp.status_code == 200
    updated = remove_resp.json()
    assert [p["id"] for p in updated["participants"]] == [alice_id]
    assert len(updated["action_items"]) == 1
    assert updated["action_items"][0]["id"] == task_id
    assert updated["action_items"][0]["assignee_id"] is None

    with session_factory() as db:
        persisted_task = db.get(ActionItem, task_id)
        assert persisted_task is not None
        assert persisted_task.assignee_id is None


def test_seeded_search_and_filter_subset_regressions(
    seeded_audit_env: tuple[TestClient, sessionmaker[Session], Settings],
) -> None:
    """Verify partial participant matching, literal SQL LIKE wildcards, date_to inclusivity, and sorting."""
    client, _, _ = seeded_audit_env

    # James Wilson appears in exactly 2 of the 8 seeded meetings
    james_resp = client.get("/api/v1/meetings", params={"participant": "james wilson"})
    assert james_resp.status_code == 200
    james_data = james_resp.json()
    assert james_data["total"] == 2
    assert len(james_data["items"]) == 2
    assert {m["title"] for m in james_data["items"]} == {
        "Engineering Weekly Standup",
        "Sprint Planning — Sprint 24",
    }

    # Literal '%' and '_' must never act as SQL LIKE wildcards
    assert client.get("/api/v1/meetings", params={"search": "%"}).json()["total"] == 0
    assert client.get("/api/v1/meetings", params={"search": "_"}).json()["total"] == 0
    assert client.get("/api/v1/meetings", params={"participant": "%"}).json()["total"] == 0

    # Combined filters + inclusive date_to (Dec 11 16:30 UTC must be included) + oldest sort
    combined = client.get(
        "/api/v1/meetings",
        params={
            "participant": "alex",
            "date_from": "2026-12-07",
            "date_to": "2026-12-11",
            "sort": "oldest",
            "page": 1,
            "page_size": 10,
        },
    )
    assert combined.status_code == 200
    combined_data = combined.json()
    ids = [m["id"] for m in combined_data["items"]]
    assert len(ids) == len(set(ids))
    assert combined_data["total"] == len(ids) == 3
    assert [m["title"] for m in combined_data["items"]] == [
        "Sprint Planning — Sprint 24",
        "Product Roadmap — Q1 Planning",
        "Engineering Weekly Standup",
    ]

    # Empty valid query returns empty envelope
    empty = client.get("/api/v1/meetings", params={"search": "nonexistent-topic-xyz"})
    assert empty.status_code == 200
    assert empty.json() == {
        "items": [],
        "total": 0,
        "page": 1,
        "page_size": 20,
        "total_pages": 0,
    }

    # Invalid date range rejected with 422
    bad_range = client.get(
        "/api/v1/meetings",
        params={"date_from": "2026-12-12", "date_to": "2026-12-01"},
    )
    assert bad_range.status_code == 422


def test_http_request_body_limits_cors_and_upload_validation(
    tmp_path: Path,
) -> None:
    """Verify ASGI Content-Length + streamed chunk 413 protection, CORS headers on 413, and import edge cases."""
    db_path = tmp_path / "limits_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    # Use a 256 KB overall HTTP limit and default Settings for isolated fast limit verification
    small_limit_settings = Settings(
        _env_file=None,
        DATABASE_URL=f"sqlite:///{db_path}",
        CORS_ORIGINS=["http://localhost:3000"],
        LOG_LEVEL="INFO",
        MAX_REQUEST_BODY_BYTES=256 * 1024,
    )
    app = create_app(settings=small_limit_settings)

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
            # Valid small TXT & VTT uploads succeed
            assert (
                client.post(
                    "/api/v1/meetings/import/file",
                    data={"title": "Small TXT", "meeting_date": "2026-12-12T10:00:00Z"},
                    files={"file": ("notes.txt", b"[00:00] Alex: Short test.", "text/plain")},
                ).status_code
                == 201
            )
            assert (
                client.post(
                    "/api/v1/meetings/import/file",
                    data={"title": "Small VTT", "meeting_date": "2026-12-12T10:00:00Z"},
                    files={
                        "file": (
                            "notes.vtt",
                            b"WEBVTT\n\n00:00:00.000 --> 00:00:04.000\n<v Alex>Hello VTT.\n",
                            "text/vtt",
                        )
                    },
                ).status_code
                == 201
            )

            # Empty, invalid UTF-8, and unsupported binary uploads fail appropriately
            assert (
                client.post(
                    "/api/v1/meetings/import/file",
                    data={"title": "Empty", "meeting_date": "2026-12-12T10:00:00Z"},
                    files={"file": ("empty.txt", b"   \n", "text/plain")},
                ).status_code
                == 422
            )
            assert (
                client.post(
                    "/api/v1/meetings/import/file",
                    data={"title": "Bad UTF8", "meeting_date": "2026-12-12T10:00:00Z"},
                    files={"file": ("bad.txt", b"\xff\xfe\x00\x80", "text/plain")},
                ).status_code
                == 415
            )
            assert (
                client.post(
                    "/api/v1/meetings/import/file",
                    data={"title": "Bad UTF8 Text", "meeting_date": "2026-12-12T10:00:00Z"},
                    files={"file": ("bad_utf8.txt", b"Alex: \xff\xfe", "text/plain")},
                ).status_code
                == 422
            )

            # Overall HTTP body > 256 KB returns 413 WITH CORS header for allowed origin
            oversized_body = client.post(
                "/api/v1/meetings/import/file",
                headers={"Origin": "http://localhost:3000"},
                data={"title": "Too Big", "meeting_date": "2026-12-12T10:00:00Z"},
                files={"file": ("big.txt", b"A" * (300 * 1024), "text/plain")},
            )
            assert oversized_body.status_code == 413
            assert oversized_body.headers.get("access-control-allow-origin") == "http://localhost:3000"

            # Disallowed origin on 413 must NOT receive access-control-allow-origin
            disallowed_413 = client.post(
                "/api/v1/meetings/import/file",
                headers={"Origin": "https://evil.example.com"},
                data={"title": "Too Big Evil", "meeting_date": "2026-12-12T10:00:00Z"},
                files={"file": ("big.txt", b"A" * (300 * 1024), "text/plain")},
            )
            assert disallowed_413.status_code == 413
            assert disallowed_413.headers.get("access-control-allow-origin") is None

            # Valid pasted transcript succeeds; > 200k chars rejected with 413
            valid_paste = client.post(
                "/api/v1/meetings/import/text",
                json={
                    "title": "Valid Small Paste",
                    "meeting_date": "2026-12-12T10:00:00Z",
                    "transcript_text": "[00:00] Alex: Quick test note.",
                },
            )
            assert valid_paste.status_code == 201

            oversized_paste = client.post(
                "/api/v1/meetings/import/text",
                json={
                    "title": "Oversized Paste",
                    "meeting_date": "2026-12-12T10:00:00Z",
                    "transcript_text": "x" * (MAX_TRANSCRIPT_CHARS + 1),
                },
            )
            assert oversized_paste.status_code == 413

        # Streamed body WITHOUT Content-Length AND spoofed small Content-Length exceeding MAX_REQUEST_BODY_BYTES
        async def _stream_oversized_without_content_length(headers: dict[str, str]) -> int:
            async def _gen() -> AsyncIterator[bytes]:
                for _ in range(10):
                    yield b"x" * (40 * 1024)  # 400 KB total > 256 KB limit, chunked

            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
                resp = await ac.post(
                    "/api/v1/meetings/import/text",
                    headers=headers,
                    content=_gen(),
                )
                assert resp.headers.get("access-control-allow-origin") == "http://localhost:3000"
                return resp.status_code

        assert (
            asyncio.run(
                _stream_oversized_without_content_length(
                    {"Origin": "http://localhost:3000", "Content-Type": "application/json"}
                )
            )
            == 413
        )
        assert (
            asyncio.run(
                _stream_oversized_without_content_length(
                    {
                        "Origin": "http://localhost:3000",
                        "Content-Type": "application/json",
                        "Content-Length": "100",
                    }
                )
            )
            == 413
        )
    finally:
        app.dependency_overrides.clear()
        engine.dispose()

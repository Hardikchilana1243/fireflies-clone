"""Integration tests for pasted and uploaded transcript meeting import endpoints."""

from collections.abc import Generator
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
from app.models import Meeting, Participant, TranscriptSegment
from app.parsers import MAX_TRANSCRIPT_CHARS, MAX_UPLOAD_FILE_BYTES
from app.services.transcript_service import import_meeting_from_text

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def import_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine, Path], None, None]:
    """Provide an isolated migrated SQLite DB and wired TestClient."""
    db_path = tmp_path / "import_api_test.db"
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
            yield client, session_factory, engine, db_path
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_import_pasted_transcript_persists_meeting_and_deduplicates_speakers(
    import_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, db_path = import_api_env

    payload = {
        "title": "Product Review Meeting",
        "description": "Pasted review notes.",
        "meeting_date": "2026-12-12T10:00:00Z",
        "transcript_text": (
            "[00:00] Alex: Welcome everyone.\n"
            "[00:05] Sarah: The design is ready.\n"
            "[00:12] alex: Great, let's ship it."
        ),
    }

    resp = client.post("/api/v1/meetings/import/text", json=payload)
    assert resp.status_code == 201
    data = resp.json()

    assert data["title"] == "Product Review Meeting"
    assert data["source"] == "manual"
    assert data["summary"] is not None
    assert data["summary"]["source"] == "heuristic"
    assert isinstance(data["action_items"], list)
    assert len(data["chapters"]) >= 1
    assert len(data["key_topics"]) >= 1
    assert data["duration_seconds"] >= 13
    assert [p["name"] for p in data["participants"]] == ["Alex", "Sarah"]
    assert len(data["transcript_segments"]) == 3
    assert data["transcript_segments"][0]["speaker"]["id"] == data["transcript_segments"][2]["speaker"]["id"]

    # Verify persistence across an independent reopened engine
    reopened = create_db_engine(f"sqlite:///{db_path}")
    reopened_factory = create_session_factory(reopened)
    try:
        with reopened_factory() as session:
            persisted = session.get(Meeting, data["id"])
            assert persisted is not None
            assert len(persisted.participants) == 2
            assert len(persisted.transcript_segments) == 3
    finally:
        reopened.dispose()


def test_import_txt_and_vtt_file_upload_success(
    import_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = import_api_env

    txt_bytes = (
        "\ufeff[00:00:00] Alex: Kickoff started.\n"
        "[00:00:10] Sarah: All systems look healthy — café launch ready.\n"
    ).encode("utf-8")
    resp = client.post(
        "/api/v1/meetings/import/file",
        data={
            "title": "Uploaded TXT Meeting",
            "description": "Uploaded via multipart form.",
            "meeting_date": "2026-12-12T11:00:00Z",
        },
        files={"file": ("meeting_notes.txt", txt_bytes, "text/plain")},
    )
    assert resp.status_code == 201
    uploaded = resp.json()
    assert uploaded["source"] == "uploaded"
    assert uploaded["title"] == "Uploaded TXT Meeting"
    assert uploaded["duration_seconds"] >= 11
    assert [p["name"] for p in uploaded["participants"]] == ["Alex", "Sarah"]
    assert len(uploaded["transcript_segments"]) == 2

    vtt_bytes = (
        b"WEBVTT\n\n"
        b"00:00:00.000 --> 00:00:04.000\n"
        b"<v Alex>Short VTT cue.</v>\n"
    )
    vtt_resp = client.post(
        "/api/v1/meetings/import/file",
        data={"title": "Uploaded VTT Meeting", "meeting_date": "2026-12-12T12:00:00Z"},
        files={"file": ("captions.vtt", vtt_bytes, "text/vtt")},
    )
    assert vtt_resp.status_code == 201
    assert vtt_resp.json()["duration_seconds"] == 4


def test_import_file_rejects_unsupported_extension_binary_encoding_and_size(
    import_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, session_factory, _, _ = import_api_env

    base_form = {"title": "Invalid Upload", "meeting_date": "2026-12-12T10:00:00Z"}

    # 1. Unsupported extension (.pdf) -> 415
    r_ext = client.post(
        "/api/v1/meetings/import/file",
        data=base_form,
        files={"file": ("notes.pdf", b"Alex: Hello", "application/pdf")},
    )
    assert r_ext.status_code == 415

    # 2. Binary bytes disguised with .txt extension -> 415
    r_bin = client.post(
        "/api/v1/meetings/import/file",
        data=base_form,
        files={"file": ("disguised.txt", b"%PDF-1.4\x00binary", "text/plain")},
    )
    assert r_bin.status_code == 415

    # 3. Invalid UTF-8 encoding -> 422
    r_enc = client.post(
        "/api/v1/meetings/import/file",
        data=base_form,
        files={"file": ("bad_utf8.txt", b"\xff\xfe\x80\x81", "text/plain")},
    )
    assert r_enc.status_code == 422

    # 4. Oversized file (> 2 MB) -> 413
    oversized = b"Alex: test\n" * ((MAX_UPLOAD_FILE_BYTES // 11) + 100)
    r_big = client.post(
        "/api/v1/meetings/import/file",
        data=base_form,
        files={"file": ("huge.txt", oversized, "text/plain")},
    )
    assert r_big.status_code == 413

    # 5. Empty uploaded file -> 422
    r_empty = client.post(
        "/api/v1/meetings/import/file",
        data=base_form,
        files={"file": ("empty.txt", b"   \n  ", "text/plain")},
    )
    assert r_empty.status_code == 422

    # Verify zero partial meetings persisted
    with session_factory() as session:
        assert session.scalar(select(func.count()).select_from(Meeting)) == 0


def test_import_text_rejects_empty_oversized_and_unsupported_fields(
    import_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = import_api_env

    # Empty transcript
    r_empty = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Empty",
            "meeting_date": "2026-12-12T10:00:00Z",
            "transcript_text": "   ",
        },
    )
    assert r_empty.status_code == 422

    # Client-supplied seeded source rejected (extra="forbid")
    r_extra = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Fake Seeded",
            "meeting_date": "2026-12-12T10:00:00Z",
            "source": "seeded",
            "transcript_text": "Alex: Hi",
        },
    )
    assert r_extra.status_code == 422

    # Oversized pasted transcript (> 200,000 chars) -> 413
    r_big = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Huge Paste",
            "meeting_date": "2026-12-12T10:00:00Z",
            "transcript_text": "Alex: word\n" * ((MAX_TRANSCRIPT_CHARS // 11) + 50),
        },
    )
    assert r_big.status_code == 413


def test_import_transaction_rolls_back_completely_on_failure(
    import_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    _, session_factory, _, _ = import_api_env

    def _boom(_session: Session) -> None:
        raise RuntimeError("Injected import failure before commit")

    with session_factory() as session:
        with pytest.raises(RuntimeError, match="Injected import failure"):
            import_meeting_from_text(
                session,
                title="Rollback Check",
                description=None,
                meeting_date=__import__("datetime").datetime(
                    2026, 12, 12, 10, 0, tzinfo=__import__("datetime").timezone.utc
                ),
                transcript_text="[00:00] Alex: Hello.\n[00:05] Sarah: World.",
                before_commit_hook=_boom,
            )

    with session_factory() as session:
        assert session.scalar(select(func.count()).select_from(Meeting)) == 0
        assert session.scalar(select(func.count()).select_from(Participant)) == 0
        assert session.scalar(select(func.count()).select_from(TranscriptSegment)) == 0

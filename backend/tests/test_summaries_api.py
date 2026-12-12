"""Integration tests for GET and PATCH /api/v1/meetings/{meeting_id}/summary."""

from collections.abc import Generator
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

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def summary_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine], None, None]:
    db_path = tmp_path / "summary_api_test.db"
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


def test_get_and_patch_summary_for_meeting_without_and_with_summary(
    summary_api_env: tuple[TestClient, sessionmaker[Session], Engine],
) -> None:
    client, _, _ = summary_api_env

    # 404 for nonexistent meeting
    assert client.get("/api/v1/meetings/999999/summary").status_code == 404
    assert (
        client.patch(
            "/api/v1/meetings/999999/summary",
            json={"overview": "Missing"},
        ).status_code
        == 404
    )

    # Metadata-only meeting has null summary initially
    manual = client.post(
        "/api/v1/meetings",
        json={
            "title": "Metadata Only Meeting",
            "meeting_date": "2026-12-14T10:00:00Z",
            "participants": [{"name": "Alex"}],
        },
    ).json()
    m_id = manual["id"]

    r_null = client.get(f"/api/v1/meetings/{m_id}/summary")
    assert r_null.status_code == 200
    assert r_null.json() is None

    # Creating empty summary fails with 422
    assert (
        client.patch(
            f"/api/v1/meetings/{m_id}/summary",
            json={"overview": "   ", "notes": "  "},
        ).status_code
        == 422
    )

    # Creating summary via PATCH succeeds and sets source='manual'
    r_created = client.patch(
        f"/api/v1/meetings/{m_id}/summary",
        json={"overview": "Custom summary overview.", "notes": "## Notes\n- Point 1"},
    )
    assert r_created.status_code == 200
    created_sum = r_created.json()
    assert created_sum["overview"] == "Custom summary overview."
    assert created_sum["notes"] == "## Notes\n- Point 1"
    assert created_sum["source"] == "manual"

    # Partial PATCH of overview preserves notes
    r_partial = client.patch(
        f"/api/v1/meetings/{m_id}/summary",
        json={"overview": "Refined overview."},
    )
    assert r_partial.status_code == 200
    assert r_partial.json()["overview"] == "Refined overview."
    assert r_partial.json()["notes"] == "## Notes\n- Point 1"
    assert r_partial.json()["source"] == "manual"

    # Unrelated meeting participants remain untouched
    detail = client.get(f"/api/v1/meetings/{m_id}").json()
    assert [p["name"] for p in detail["participants"]] == ["Alex"]

    # Reject extra forbidden provenance fields & null overview
    assert (
        client.patch(
            f"/api/v1/meetings/{m_id}/summary",
            json={"source": "seeded"},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/v1/meetings/{m_id}/summary",
            json={"overview": None},
        ).status_code
        == 422
    )

"""Shared pytest fixtures for backend foundation tests."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, clear_settings_cache
from app.main import create_app


@pytest.fixture(autouse=True)
def reset_settings_cache() -> Generator[None, None, None]:
    """Ensure cached settings do not leak across tests."""
    clear_settings_cache()
    yield
    clear_settings_cache()


@pytest.fixture
def temp_settings(tmp_path: Path) -> Settings:
    """Provide isolated Settings backed by a temporary SQLite path."""
    db_file = tmp_path / "test_app.db"
    return Settings(
        _env_file=None,
        DATABASE_URL=f"sqlite:///{db_file}",
        CORS_ORIGINS=["http://localhost:3000", "http://127.0.0.1:3000"],
        LOG_LEVEL="INFO",
    )


@pytest.fixture
def client(temp_settings: Settings) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient configured with isolated test settings."""
    app = create_app(settings=temp_settings)
    with TestClient(app) as test_client:
        yield test_client

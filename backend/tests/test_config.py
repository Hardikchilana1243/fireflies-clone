"""Tests for centralized Pydantic environment configuration."""

from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import BACKEND_DIR, Settings, clear_settings_cache, get_settings


def test_settings_load_expected_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    for var in (
        "APP_NAME",
        "APP_VERSION",
        "APP_ENV",
        "DEBUG",
        "API_V1_PREFIX",
        "DATABASE_URL",
        "CORS_ORIGINS",
        "LOG_LEVEL",
    ):
        monkeypatch.delenv(var, raising=False)

    settings = Settings(_env_file=None)

    assert settings.APP_NAME == "Fireflies Clone API"
    assert settings.APP_VERSION == "0.1.0"
    assert settings.APP_ENV == "development"
    assert settings.DEBUG is False
    assert settings.API_V1_PREFIX == "/api/v1"
    assert settings.DATABASE_URL == f"sqlite:///{BACKEND_DIR / 'data' / 'fireflies.db'}"
    assert settings.CORS_ORIGINS == ["http://localhost:3000", "http://127.0.0.1:3000"]
    assert settings.LOG_LEVEL == "INFO"
    assert settings.MAX_REQUEST_BODY_BYTES == 3 * 1024 * 1024


def test_settings_environment_overrides_and_cache_reset(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    custom_db = tmp_path / "custom.db"
    monkeypatch.setenv("APP_NAME", "Custom Fireflies API")
    monkeypatch.setenv("APP_ENV", "testing")
    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.setenv("API_V1_PREFIX", "api/v1/")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{custom_db}")
    monkeypatch.setenv("CORS_ORIGINS", '["https://app.example.com"]')
    monkeypatch.setenv("LOG_LEVEL", "debug")

    clear_settings_cache()
    settings = get_settings()

    assert settings.APP_NAME == "Custom Fireflies API"
    assert settings.APP_ENV == "testing"
    assert settings.DEBUG is True
    assert settings.API_V1_PREFIX == "/api/v1"
    assert settings.DATABASE_URL == f"sqlite:///{custom_db}"
    assert settings.CORS_ORIGINS == ["https://app.example.com"]
    assert settings.LOG_LEVEL == "DEBUG"


def test_relative_sqlite_url_resolves_against_backend_dir() -> None:
    settings = Settings(_env_file=None, DATABASE_URL="sqlite:///./data/custom_rel.db")
    expected_path = (BACKEND_DIR / "data" / "custom_rel.db").resolve()

    assert settings.DATABASE_URL == f"sqlite:///{expected_path}"


def test_wildcard_cors_origin_is_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, CORS_ORIGINS=["*"])

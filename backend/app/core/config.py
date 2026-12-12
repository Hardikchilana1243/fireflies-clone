"""Centralized application configuration powered by Pydantic Settings."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import make_url

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_ENV_FILE = BACKEND_DIR / ".env"
DEFAULT_SQLITE_PATH = BACKEND_DIR / "data" / "fireflies.db"
VALID_LOG_LEVELS = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}


class Settings(BaseSettings):
    """Typed environment settings for the FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=DEFAULT_ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "Fireflies Clone API"
    APP_VERSION: str = "0.1.0"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    DATABASE_URL: str = f"sqlite:///{DEFAULT_SQLITE_PATH}"
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )
    LOG_LEVEL: str = "INFO"
    MAX_REQUEST_BODY_BYTES: int = Field(default=3 * 1024 * 1024, gt=0)

    @field_validator("API_V1_PREFIX")
    @classmethod
    def normalize_api_prefix(cls, value: str) -> str:
        cleaned = value.strip().rstrip("/")
        if not cleaned:
            return "/api/v1"
        return cleaned if cleaned.startswith("/") else f"/{cleaned}"

    @field_validator("DATABASE_URL")
    @classmethod
    def resolve_sqlite_url(cls, value: str) -> str:
        url = make_url(value)
        if not url.drivername.startswith("sqlite"):
            raise ValueError("Only SQLite DATABASE_URL values are supported.")
        if url.database and url.database != ":memory:":
            db_path = Path(url.database)
            if not db_path.is_absolute():
                resolved = (BACKEND_DIR / db_path).resolve()
                return str(url.set(database=str(resolved)))
        return value

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON must be a list of origins.")
                items = [str(item) for item in parsed]
            else:
                items = raw.split(",")
        elif isinstance(value, list):
            items = [str(item) for item in value]
        else:
            raise ValueError("CORS_ORIGINS must be a list or comma-separated string.")

        origins: list[str] = []
        for item in items:
            origin = item.strip().rstrip("/")
            if not origin:
                continue
            if origin == "*":
                raise ValueError("Unrestricted wildcard '*' is not allowed in CORS_ORIGINS.")
            origins.append(origin)
        return origins

    @field_validator("LOG_LEVEL")
    @classmethod
    def validate_log_level(cls, value: str) -> str:
        normalized = value.strip().upper()
        if normalized not in VALID_LOG_LEVELS:
            raise ValueError(
                f"Invalid LOG_LEVEL '{value}'. Must be one of {sorted(VALID_LOG_LEVELS)}."
            )
        return normalized


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()


def clear_settings_cache() -> None:
    """Reset the cached Settings instance (useful in tests)."""
    get_settings.cache_clear()

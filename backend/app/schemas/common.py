"""Shared Pydantic validation and UTC normalization helpers."""

import re
from datetime import datetime, timezone
from typing import Literal
from urllib.parse import urlparse

MeetingSource = Literal["seeded", "manual", "uploaded"]
HEX_OR_TOKEN_COLOR_RE = re.compile(r"^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z][a-zA-Z0-9_-]{1,31})$")


def normalize_utc_datetime(value: datetime) -> datetime:
    """Normalize datetimes to timezone-aware UTC (naive inputs are treated as UTC)."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def strip_required_text(value: str, *, field_name: str, max_length: int) -> str:
    """Trim whitespace and enforce non-empty bounded text."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be blank.")
    if len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be at most {max_length} characters.")
    return cleaned


def strip_optional_text(value: str | None, *, field_name: str, max_length: int | None = None) -> str | None:
    """Trim optional text, converting blank strings to None."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if max_length is not None and len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be at most {max_length} characters.")
    return cleaned


def validate_safe_media_url(value: str | None) -> str | None:
    """Allow safe relative paths (/...) or http/https URLs; reject unsafe schemes."""
    cleaned = strip_optional_text(value, field_name="media_url", max_length=2048)
    if cleaned is None:
        return None
    if any(ch.isspace() for ch in cleaned):
        raise ValueError("media_url must not contain whitespace.")
    if cleaned.startswith("/") and not cleaned.startswith("//"):
        return cleaned
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() in {"http", "https"} and bool(parsed.netloc):
        return cleaned
    raise ValueError("media_url must be a valid http/https URL or relative '/' path.")


def validate_optional_email(value: str | None) -> str | None:
    """Validate optional email format without external dependencies."""
    cleaned = strip_optional_text(value, field_name="email", max_length=255)
    if cleaned is None:
        return None
    if any(ch.isspace() for ch in cleaned) or "@" not in cleaned:
        raise ValueError("email must be a valid email address.")
    local, _, domain = cleaned.partition("@")
    if not local or "." not in domain or domain.startswith(".") or domain.endswith("."):
        raise ValueError("email must be a valid email address.")
    return cleaned


def validate_optional_color(value: str | None) -> str | None:
    """Validate optional hex color or CSS color token."""
    cleaned = strip_optional_text(value, field_name="avatar_color", max_length=32)
    if cleaned is None:
        return None
    if not HEX_OR_TOKEN_COLOR_RE.match(cleaned):
        raise ValueError("avatar_color must be a hex color (e.g. #6366f1) or token.")
    return cleaned

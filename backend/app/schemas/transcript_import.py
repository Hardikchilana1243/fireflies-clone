"""Pydantic schemas for transcript paste and file import workflows."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.schemas.common import (
    normalize_utc_datetime,
    strip_optional_text,
    strip_required_text,
)


class TranscriptImportMetadata(BaseModel):
    """Validated metadata shared by pasted and uploaded transcript imports."""

    model_config = ConfigDict(extra="forbid")

    title: str
    description: str | None = None
    meeting_date: datetime

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return strip_required_text(value, field_name="title", max_length=255)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")

    @field_validator("meeting_date")
    @classmethod
    def validate_meeting_date(cls, value: datetime) -> datetime:
        return normalize_utc_datetime(value)


class TranscriptPasteImport(TranscriptImportMetadata):
    """Input schema for POST /api/v1/meetings/import/text."""

    transcript_text: str

    @field_validator("transcript_text")
    @classmethod
    def validate_transcript_text(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("transcript_text must not be empty.")
        return value

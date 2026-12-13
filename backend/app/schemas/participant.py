"""Participant Pydantic schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.schemas.common import (
    strip_optional_text,
    strip_required_text,
    validate_optional_color,
    validate_optional_email,
)


class ParticipantBrief(BaseModel):
    """Compact speaker/assignee summary embedded inside transcripts and tasks."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    role: str | None = None
    avatar_color: str | None = None


class ParticipantCreate(BaseModel):
    """Input schema for creating a meeting participant."""

    model_config = ConfigDict(extra="forbid")

    name: str
    email: str | None = None
    role: str | None = None
    avatar_color: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return strip_required_text(value, field_name="name", max_length=150)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        return validate_optional_email(value)

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="role", max_length=100)

    @field_validator("avatar_color")
    @classmethod
    def validate_avatar_color(cls, value: str | None) -> str | None:
        return validate_optional_color(value)


class ParticipantUpdate(BaseModel):
    """Input schema for updating/adding participants via PATCH /meetings/{id}.

    - When ``id`` is provided, updates that existing participant on the meeting.
    - When ``id`` is omitted or null, creates a new participant on the meeting.
    """

    model_config = ConfigDict(extra="forbid")

    id: int | None = None
    name: str | None = None
    email: str | None = None
    role: str | None = None
    avatar_color: str | None = None

    @field_validator("id")
    @classmethod
    def validate_id(cls, value: int | None) -> int | None:
        if value is not None and value <= 0:
            raise ValueError("participant id must be a positive integer.")
        return value

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, field_name="name", max_length=150)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        return validate_optional_email(value)

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="role", max_length=100)

    @field_validator("avatar_color")
    @classmethod
    def validate_avatar_color(cls, value: str | None) -> str | None:
        return validate_optional_color(value)


class ParticipantResponse(BaseModel):
    """Serialized participant record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    name: str
    email: str | None
    role: str | None
    avatar_color: str | None
    created_at: datetime
    updated_at: datetime


class ParticipantDirectoryItem(BaseModel):
    """Distinct dataset-wide participant identity summary across meetings."""

    name: str
    email: str | None = None
    role: str | None = None
    avatar_color: str | None = None
    meeting_count: int


class ParticipantDirectoryResponse(BaseModel):
    """Response envelope for GET /api/v1/meetings/participants."""

    items: list[ParticipantDirectoryItem]
    total: int

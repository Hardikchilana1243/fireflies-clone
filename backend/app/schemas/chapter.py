"""Meeting chapter Pydantic request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import strip_optional_text, strip_required_text


class MeetingChapterCreate(BaseModel):
    """Input schema for adding a chronological chapter to a meeting."""

    model_config = ConfigDict(extra="forbid")

    title: str
    description: str | None = None
    start_ms: int = Field(ge=0)
    end_ms: int | None = Field(default=None, gt=0)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return strip_required_text(value, field_name="title", max_length=255)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")

    @model_validator(mode="after")
    def validate_bounds(self) -> "MeetingChapterCreate":
        if self.end_ms is not None and self.end_ms <= self.start_ms:
            raise ValueError("end_ms must be greater than start_ms.")
        return self


class MeetingChapterUpdate(BaseModel):
    """Partial update schema for editing an existing chapter."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    description: str | None = None
    start_ms: int | None = Field(default=None, ge=0)
    end_ms: int | None = Field(default=None, gt=0)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, field_name="title", max_length=255)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")


class MeetingChapterResponse(BaseModel):
    """Serialized chronological chapter marker."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    title: str
    description: str | None
    start_ms: int
    end_ms: int | None
    created_at: datetime
    updated_at: datetime

"""Key topic Pydantic request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import strip_optional_text, strip_required_text


class KeyTopicCreate(BaseModel):
    """Input schema for adding a key topic to a meeting."""

    model_config = ConfigDict(extra="forbid")

    name: str
    description: str | None = None
    position: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return strip_required_text(value, field_name="name", max_length=120)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")


class KeyTopicUpdate(BaseModel):
    """Partial update schema for editing an existing key topic."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    description: str | None = None
    position: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, field_name="name", max_length=120)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")


class KeyTopicResponse(BaseModel):
    """Serialized discussion key topic."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    name: str
    description: str | None
    position: int
    created_at: datetime
    updated_at: datetime

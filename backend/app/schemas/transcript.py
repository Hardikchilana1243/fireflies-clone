"""Transcript segment Pydantic request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import strip_required_text
from app.schemas.participant import ParticipantBrief


class TranscriptSegmentCreate(BaseModel):
    """Input schema for adding a transcript segment to an existing meeting."""

    model_config = ConfigDict(extra="forbid")

    participant_id: int = Field(gt=0)
    start_ms: int = Field(ge=0)
    end_ms: int = Field(gt=0)
    text: str

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        return strip_required_text(value, field_name="text", max_length=20_000)

    @model_validator(mode="after")
    def validate_time_range(self) -> "TranscriptSegmentCreate":
        if self.end_ms <= self.start_ms:
            raise ValueError("end_ms must be greater than start_ms.")
        return self


class TranscriptSegmentUpdate(BaseModel):
    """Partial update schema for editing an existing transcript segment."""

    model_config = ConfigDict(extra="forbid")

    participant_id: int | None = Field(default=None, gt=0)
    start_ms: int | None = Field(default=None, ge=0)
    end_ms: int | None = Field(default=None, gt=0)
    text: str | None = None

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, field_name="text", max_length=20_000)


class TranscriptSegmentResponse(BaseModel):
    """Serialized speaker-attributed transcript segment with millisecond timestamps."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    participant_id: int
    speaker: ParticipantBrief = Field(validation_alias="participant")
    start_ms: int
    end_ms: int
    text: str
    created_at: datetime
    updated_at: datetime

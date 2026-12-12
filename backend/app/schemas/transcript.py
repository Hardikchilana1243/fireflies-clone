"""Transcript segment Pydantic response schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.participant import ParticipantBrief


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

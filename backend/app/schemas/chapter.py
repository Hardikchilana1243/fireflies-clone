"""Meeting chapter Pydantic response schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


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

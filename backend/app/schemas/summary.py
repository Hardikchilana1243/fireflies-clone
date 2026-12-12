"""Meeting summary Pydantic request and response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

SummarySource = Literal["seeded", "mocked", "heuristic", "manual"]


class MeetingSummaryUpdate(BaseModel):
    """Partial update schema for PATCH /api/v1/meetings/{meeting_id}/summary."""

    model_config = ConfigDict(extra="forbid")

    overview: str | None = None
    notes: str | None = None


class MeetingSummaryResponse(BaseModel):
    """Serialized meeting summary and notes."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    overview: str
    notes: str
    source: SummarySource
    created_at: datetime
    updated_at: datetime

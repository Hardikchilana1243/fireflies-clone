"""Meeting summary Pydantic response schema."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

SummarySource = Literal["seeded", "mocked", "heuristic", "manual"]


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

"""Action item Pydantic response schema."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.participant import ParticipantBrief


class ActionItemResponse(BaseModel):
    """Serialized action item with optional assignee details."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    assignee_id: int | None
    assignee: ParticipantBrief | None = None
    description: str
    is_completed: bool
    due_date: date | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime

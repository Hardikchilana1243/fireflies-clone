"""Key topic Pydantic response schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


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

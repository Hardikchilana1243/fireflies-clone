"""Action item Pydantic request and response schemas."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import MeetingSource, strip_required_text
from app.schemas.participant import ParticipantBrief

ActionItemStatusFilter = Literal["all", "pending", "completed"]


class ActionItemCreate(BaseModel):
    """Input schema for creating an action item inside a meeting."""

    model_config = ConfigDict(extra="forbid")

    description: str
    assignee_id: int | None = Field(default=None, gt=0)
    due_date: date | None = None

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        return strip_required_text(value, field_name="description", max_length=2000)


class ActionItemUpdate(BaseModel):
    """Partial update schema for PATCH /api/v1/action-items/{action_item_id}."""

    model_config = ConfigDict(extra="forbid")

    description: str | None = None
    assignee_id: int | None = Field(default=None, gt=0)
    due_date: date | None = None
    is_completed: bool | None = None

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, field_name="description", max_length=2000)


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


class ActionItemFeedItem(ActionItemResponse):
    """Action item enriched with originating meeting metadata for global Task Manager views."""

    meeting_title: str
    meeting_date: datetime
    meeting_source: MeetingSource


class ActionItemFeedResponse(BaseModel):
    """Paginated cross-meeting action item feed."""

    items: list[ActionItemFeedItem]
    total: int
    page: int
    page_size: int
    total_pages: int

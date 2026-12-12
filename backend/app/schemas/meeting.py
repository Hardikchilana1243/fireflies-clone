"""Meeting Pydantic request and response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.action_item import ActionItemResponse
from app.schemas.chapter import MeetingChapterResponse
from app.schemas.common import (
    normalize_utc_datetime,
    strip_optional_text,
    strip_required_text,
    validate_safe_media_url,
)
from app.schemas.key_topic import KeyTopicResponse
from app.schemas.participant import (
    ParticipantCreate,
    ParticipantResponse,
    ParticipantUpdate,
)
from app.schemas.summary import MeetingSummaryResponse
from app.schemas.transcript import TranscriptSegmentResponse

MediaType = Literal["audio", "video"]
MeetingSource = Literal["seeded", "manual", "uploaded"]
MeetingSort = Literal["newest", "oldest"]


class MeetingCreate(BaseModel):
    """Input schema for creating a manual meeting with optional participants."""

    model_config = ConfigDict(extra="forbid")

    title: str
    description: str | None = None
    meeting_date: datetime
    duration_seconds: int = Field(default=0, ge=0)
    media_url: str | None = None
    media_type: MediaType | None = None
    participants: list[ParticipantCreate] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return strip_required_text(value, field_name="title", max_length=255)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return strip_optional_text(value, field_name="description")

    @field_validator("meeting_date")
    @classmethod
    def validate_meeting_date(cls, value: datetime) -> datetime:
        return normalize_utc_datetime(value)

    @field_validator("media_url")
    @classmethod
    def validate_media_url(cls, value: str | None) -> str | None:
        return validate_safe_media_url(value)


class MeetingUpdate(BaseModel):
    """Partial update schema for PATCH /api/v1/meetings/{id}."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    description: str | None = None
    meeting_date: datetime | None = None
    duration_seconds: int | None = Field(default=None, ge=0)
    media_url: str | None = None
    media_type: MediaType | None = None
    participants: list[ParticipantUpdate] | None = None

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

    @field_validator("meeting_date")
    @classmethod
    def validate_meeting_date(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return normalize_utc_datetime(value)

    @field_validator("media_url")
    @classmethod
    def validate_media_url(cls, value: str | None) -> str | None:
        return validate_safe_media_url(value)


class MeetingListItem(BaseModel):
    """Meeting summary card returned in paginated library responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    meeting_date: datetime
    duration_seconds: int
    media_url: str | None
    media_type: MediaType | None
    source: MeetingSource
    participants: list[ParticipantResponse]
    created_at: datetime
    updated_at: datetime


class MeetingListResponse(BaseModel):
    """Paginated Meetings Library response envelope."""

    items: list[MeetingListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class MeetingDetail(BaseModel):
    """Complete nested meeting workspace payload for GET /api/v1/meetings/{id}."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    meeting_date: datetime
    duration_seconds: int
    media_url: str | None
    media_type: MediaType | None
    source: MeetingSource
    participants: list[ParticipantResponse]
    transcript_segments: list[TranscriptSegmentResponse]
    summary: MeetingSummaryResponse | None
    action_items: list[ActionItemResponse]
    chapters: list[MeetingChapterResponse]
    key_topics: list[KeyTopicResponse]
    created_at: datetime
    updated_at: datetime

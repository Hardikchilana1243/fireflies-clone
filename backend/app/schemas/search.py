"""Pydantic schemas for topic directory filtering and global transcript-content search."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.meeting import MeetingSource
from app.schemas.participant import ParticipantBrief


class TopicDirectoryItem(BaseModel):
    """Normalized key topic entry across persisted meetings."""

    topic: str
    meeting_count: int


class TopicDirectoryResponse(BaseModel):
    """Response payload for GET /api/v1/meetings/topics."""

    items: list[TopicDirectoryItem]
    total: int


class GlobalSearchTranscriptSnippet(BaseModel):
    """Matching transcript turn returned inside global search results."""

    model_config = ConfigDict(from_attributes=True)

    segment_id: int
    start_ms: int
    end_ms: int
    speaker_name: str | None = None
    text: str


class GlobalSearchResultItem(BaseModel):
    """Deduplicated meeting match combining title and transcript hits."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    source: MeetingSource
    title_match: bool
    transcript_match_count: int
    snippets: list[GlobalSearchTranscriptSnippet]
    participants: list[ParticipantBrief] = []


class GlobalSearchResponse(BaseModel):
    """Paginated global search response across titles and transcript segments."""

    query: str
    items: list[GlobalSearchResultItem]
    total: int
    page: int
    page_size: int
    total_pages: int

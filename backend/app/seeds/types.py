"""Typed dataclasses representing offline seed fixtures."""

from dataclasses import dataclass
from datetime import date, datetime


@dataclass(frozen=True)
class ParticipantSeed:
    name: str
    role: str | None = None
    email: str | None = None
    avatar_color: str | None = None


@dataclass(frozen=True)
class SegmentSeed:
    speaker_name: str
    start_ms: int
    end_ms: int
    text: str


@dataclass(frozen=True)
class SummarySeed:
    overview: str
    notes: str
    source: str = "seeded"


@dataclass(frozen=True)
class ActionItemSeed:
    description: str
    assignee_name: str | None = None
    due_date: date | None = None
    is_completed: bool = False
    completed_at: datetime | None = None


@dataclass(frozen=True)
class ChapterSeed:
    title: str
    description: str | None
    start_ms: int
    end_ms: int | None


@dataclass(frozen=True)
class TopicSeed:
    name: str
    description: str | None
    position: int


@dataclass(frozen=True)
class MeetingSeed:
    title: str
    description: str
    meeting_date: datetime
    duration_seconds: int
    participants: tuple[ParticipantSeed, ...]
    segments: tuple[SegmentSeed, ...]
    summary: SummarySeed
    action_items: tuple[ActionItemSeed, ...]
    chapters: tuple[ChapterSeed, ...]
    key_topics: tuple[TopicSeed, ...]
    source: str = "seeded"
    media_url: str | None = None
    media_type: str | None = None

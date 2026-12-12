"""Typed input and output contracts for the framework-independent intelligence engine."""

from dataclasses import dataclass
from datetime import date, datetime


@dataclass(frozen=True)
class IntelligenceParticipant:
    """Participant identity supplied to the intelligence engine."""

    id: int
    name: str


@dataclass(frozen=True)
class IntelligenceSegment:
    """Ordered transcript utterance supplied to the intelligence engine."""

    participant_id: int
    speaker_name: str
    start_ms: int
    end_ms: int
    text: str


@dataclass(frozen=True)
class IntelligenceInput:
    """Complete transcript input required to generate meeting intelligence."""

    title: str
    meeting_date: datetime
    duration_seconds: int
    participants: tuple[IntelligenceParticipant, ...]
    segments: tuple[IntelligenceSegment, ...]


@dataclass(frozen=True)
class GeneratedActionItem:
    """Extracted commitment grounded in a transcript statement."""

    description: str
    assignee_participant_id: int | None = None
    due_date: date | None = None


@dataclass(frozen=True)
class GeneratedTopic:
    """Extracted discussion topic with deterministic ordering."""

    name: str
    description: str | None
    position: int


@dataclass(frozen=True)
class GeneratedChapter:
    """Chronological section derived from actual transcript timestamps."""

    title: str
    description: str
    start_ms: int
    end_ms: int


@dataclass(frozen=True)
class GeneratedIntelligence:
    """Complete deterministic output of the meeting intelligence pipeline."""

    overview: str
    notes: str
    discussion_points: tuple[str, ...]
    decisions: tuple[str, ...]
    action_items: tuple[GeneratedActionItem, ...]
    key_topics: tuple[GeneratedTopic, ...]
    chapters: tuple[GeneratedChapter, ...]

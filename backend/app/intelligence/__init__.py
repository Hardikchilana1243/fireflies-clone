"""Framework-independent deterministic meeting intelligence package."""

from app.intelligence.action_extractor import extract_action_items
from app.intelligence.chapter_generator import generate_chapters
from app.intelligence.generator import generate_meeting_intelligence
from app.intelligence.summarizer import SummaryResult, summarize_transcript
from app.intelligence.topic_extractor import extract_key_topics
from app.intelligence.types import (
    GeneratedActionItem,
    GeneratedChapter,
    GeneratedIntelligence,
    GeneratedTopic,
    IntelligenceInput,
    IntelligenceParticipant,
    IntelligenceSegment,
)

__all__ = [
    "GeneratedActionItem",
    "GeneratedChapter",
    "GeneratedIntelligence",
    "GeneratedTopic",
    "IntelligenceInput",
    "IntelligenceParticipant",
    "IntelligenceSegment",
    "SummaryResult",
    "extract_action_items",
    "extract_key_topics",
    "generate_chapters",
    "generate_meeting_intelligence",
    "summarize_transcript",
]

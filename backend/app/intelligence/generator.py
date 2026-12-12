"""Orchestrator combining summarizer, action extractor, topic extractor, and chapters."""

from app.intelligence.action_extractor import extract_action_items
from app.intelligence.chapter_generator import generate_chapters
from app.intelligence.summarizer import summarize_transcript
from app.intelligence.topic_extractor import extract_key_topics
from app.intelligence.types import GeneratedIntelligence, IntelligenceInput


def generate_meeting_intelligence(data: IntelligenceInput) -> GeneratedIntelligence:
    """Run all deterministic meeting intelligence generators on structured transcript input."""
    action_items = extract_action_items(data)
    summary = summarize_transcript(data, action_items=action_items)
    key_topics = extract_key_topics(data)
    chapters = generate_chapters(data)

    return GeneratedIntelligence(
        overview=summary.overview,
        notes=summary.notes,
        discussion_points=summary.discussion_points,
        decisions=summary.decisions,
        action_items=action_items,
        key_topics=key_topics,
        chapters=chapters,
    )

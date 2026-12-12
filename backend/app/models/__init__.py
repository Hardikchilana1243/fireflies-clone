"""ORM model registry.

Importing this package registers all business models with ``Base.metadata`` so
Alembic autogenerate and isolated test fixtures discover every table cleanly.
"""

from app.models.action_item import ActionItem
from app.models.key_topic import KeyTopic
from app.models.meeting import Meeting
from app.models.meeting_chapter import MeetingChapter
from app.models.meeting_summary import MeetingSummary
from app.models.participant import Participant
from app.models.transcript_segment import TranscriptSegment

__all__ = [
    "ActionItem",
    "KeyTopic",
    "Meeting",
    "MeetingChapter",
    "MeetingSummary",
    "Participant",
    "TranscriptSegment",
]

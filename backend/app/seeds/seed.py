"""Validation and idempotent transactional seeding for initial meeting data."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.orm import Session

import app.models  # noqa: F401 - register ORM mappers before querying
from app.models import (
    ActionItem,
    KeyTopic,
    Meeting,
    MeetingChapter,
    MeetingSummary,
    Participant,
    TranscriptSegment,
)
from app.seeds.data import ALL_MEETINGS
from app.seeds.history import SeedHistory
from app.seeds.types import MeetingSeed

SEED_KEY = "initial_meetings_v1"
SEED_VERSION = "1.0.0"


class SeedValidationError(ValueError):
    """Raised when seed fixtures violate structural or temporal invariants."""


@dataclass(frozen=True)
class SeedReport:
    """Summary of a seed execution and resulting SQLite table row counts."""

    applied: bool
    seed_key: str
    version: str
    counts: dict[str, int]


def validate_seed_dataset(meetings: Sequence[MeetingSeed]) -> None:
    """Validate all seed fixtures prior to database insertion."""
    if len(meetings) != 8:
        raise SeedValidationError(f"Expected exactly 8 seed meetings, got {len(meetings)}.")

    for meeting in meetings:
        if not meeting.title.strip():
            raise SeedValidationError("Seed meeting title must not be blank.")
        if not meeting.description.strip():
            raise SeedValidationError(f"{meeting.title}: description must not be blank.")
        if meeting.duration_seconds <= 0:
            raise SeedValidationError(f"{meeting.title}: duration_seconds must be positive.")
        if meeting.source != "seeded":
            raise SeedValidationError(f"{meeting.title}: source must be 'seeded'.")
        if meeting.media_url is not None or meeting.media_type is not None:
            raise SeedValidationError(
                f"{meeting.title}: media_url and media_type must remain null without real media."
            )

        if not (3 <= len(meeting.participants) <= 5):
            raise SeedValidationError(
                f"{meeting.title}: expected 3-5 participants, got {len(meeting.participants)}."
            )
        participant_names = [p.name.strip() for p in meeting.participants]
        if any(not name for name in participant_names):
            raise SeedValidationError(f"{meeting.title}: participant name must not be blank.")
        if len(set(participant_names)) != len(participant_names):
            raise SeedValidationError(
                f"{meeting.title}: seed fixture participants must have distinct names."
            )
        valid_speakers = set(participant_names)

        duration_ms = meeting.duration_seconds * 1000
        if not (35 <= len(meeting.segments) <= 60):
            raise SeedValidationError(
                f"{meeting.title}: expected 35-60 segments, got {len(meeting.segments)}."
            )

        prev_start_ms = -1
        for idx, segment in enumerate(meeting.segments):
            if segment.speaker_name not in valid_speakers:
                raise SeedValidationError(
                    f"{meeting.title} segment {idx}: unknown speaker '{segment.speaker_name}'."
                )
            if not segment.text.strip():
                raise SeedValidationError(f"{meeting.title} segment {idx}: text must not be blank.")
            if segment.start_ms < 0 or segment.end_ms <= segment.start_ms:
                raise SeedValidationError(
                    f"{meeting.title} segment {idx}: invalid bounds [{segment.start_ms}, {segment.end_ms}]."
                )
            if segment.end_ms > duration_ms:
                raise SeedValidationError(
                    f"{meeting.title} segment {idx}: end_ms {segment.end_ms} exceeds duration {duration_ms}."
                )
            if segment.start_ms < prev_start_ms:
                raise SeedValidationError(
                    f"{meeting.title} segment {idx}: timestamps are not chronologically ordered."
                )
            prev_start_ms = segment.start_ms

        if not meeting.summary.overview.strip() or not meeting.summary.notes.strip():
            raise SeedValidationError(f"{meeting.title}: summary overview and notes must be non-empty.")
        if meeting.summary.source != "seeded":
            raise SeedValidationError(f"{meeting.title}: summary source must be 'seeded'.")

        if not (4 <= len(meeting.action_items) <= 6):
            raise SeedValidationError(
                f"{meeting.title}: expected 4-6 action items, got {len(meeting.action_items)}."
            )
        for idx, item in enumerate(meeting.action_items):
            if not item.description.strip():
                raise SeedValidationError(
                    f"{meeting.title} action_item {idx}: description must not be blank."
                )
            if item.assignee_name is not None and item.assignee_name not in valid_speakers:
                raise SeedValidationError(
                    f"{meeting.title} action_item {idx}: unknown assignee '{item.assignee_name}'."
                )
            if item.is_completed and item.completed_at is None:
                raise SeedValidationError(
                    f"{meeting.title} action_item {idx}: completed task missing completed_at."
                )
            if not item.is_completed and item.completed_at is not None:
                raise SeedValidationError(
                    f"{meeting.title} action_item {idx}: open task must not set completed_at."
                )

        if not (3 <= len(meeting.chapters) <= 5):
            raise SeedValidationError(
                f"{meeting.title}: expected 3-5 chapters, got {len(meeting.chapters)}."
            )
        prev_chapter_ms = -1
        for idx, chapter in enumerate(meeting.chapters):
            if not chapter.title.strip():
                raise SeedValidationError(f"{meeting.title} chapter {idx}: title must not be blank.")
            if chapter.start_ms < 0 or chapter.start_ms > duration_ms:
                raise SeedValidationError(
                    f"{meeting.title} chapter {idx}: start_ms {chapter.start_ms} out of bounds."
                )
            if chapter.end_ms is not None and (
                chapter.end_ms <= chapter.start_ms or chapter.end_ms > duration_ms
            ):
                raise SeedValidationError(
                    f"{meeting.title} chapter {idx}: invalid end_ms {chapter.end_ms}."
                )
            if chapter.start_ms < prev_chapter_ms:
                raise SeedValidationError(
                    f"{meeting.title} chapter {idx}: chapters are not chronologically ordered."
                )
            prev_chapter_ms = chapter.start_ms

        if not (4 <= len(meeting.key_topics) <= 6):
            raise SeedValidationError(
                f"{meeting.title}: expected 4-6 key topics, got {len(meeting.key_topics)}."
            )
        topic_names: set[str] = set()
        for expected_pos, topic in enumerate(meeting.key_topics):
            clean_name = topic.name.strip()
            if not clean_name:
                raise SeedValidationError(f"{meeting.title}: key topic name must not be blank.")
            if clean_name in topic_names:
                raise SeedValidationError(f"{meeting.title}: duplicate key topic '{clean_name}'.")
            if topic.position != expected_pos:
                raise SeedValidationError(
                    f"{meeting.title} topic '{clean_name}': expected position {expected_pos}, got {topic.position}."
                )
            topic_names.add(clean_name)


def collect_table_counts(session: Session) -> dict[str, int]:
    """Return actual row counts for all seven business tables and seed_history."""
    models_to_count = [
        ("meetings", Meeting),
        ("participants", Participant),
        ("transcript_segments", TranscriptSegment),
        ("meeting_summaries", MeetingSummary),
        ("action_items", ActionItem),
        ("meeting_chapters", MeetingChapter),
        ("key_topics", KeyTopic),
        ("seed_history", SeedHistory),
    ]
    return {
        label: int(session.scalar(select(func.count()).select_from(model)) or 0)
        for label, model in models_to_count
    }


def run_seed(
    session: Session,
    *,
    meetings: Sequence[MeetingSeed] = ALL_MEETINGS,
    before_commit_hook: Callable[[Session], None] | None = None,
) -> SeedReport:
    """Seed initial meetings idempotently inside a single database transaction."""
    existing_marker = session.scalar(
        select(SeedHistory).where(SeedHistory.seed_key == SEED_KEY)
    )
    if existing_marker is not None:
        return SeedReport(
            applied=False,
            seed_key=SEED_KEY,
            version=existing_marker.version,
            counts=collect_table_counts(session),
        )

    validate_seed_dataset(meetings)

    try:
        for meeting_seed in meetings:
            meeting = Meeting(
                title=meeting_seed.title,
                description=meeting_seed.description,
                meeting_date=meeting_seed.meeting_date,
                duration_seconds=meeting_seed.duration_seconds,
                media_url=meeting_seed.media_url,
                media_type=meeting_seed.media_type,
                source=meeting_seed.source,
            )
            session.add(meeting)
            session.flush()

            participants_by_name: dict[str, Participant] = {}
            for p_seed in meeting_seed.participants:
                participant = Participant(
                    meeting_id=meeting.id,
                    name=p_seed.name,
                    role=p_seed.role,
                    email=p_seed.email,
                    avatar_color=p_seed.avatar_color,
                )
                session.add(participant)
                participants_by_name[p_seed.name] = participant
            session.flush()

            for seg_seed in meeting_seed.segments:
                speaker = participants_by_name[seg_seed.speaker_name]
                session.add(
                    TranscriptSegment(
                        meeting_id=meeting.id,
                        participant_id=speaker.id,
                        start_ms=seg_seed.start_ms,
                        end_ms=seg_seed.end_ms,
                        text=seg_seed.text,
                    )
                )

            session.add(
                MeetingSummary(
                    meeting_id=meeting.id,
                    overview=meeting_seed.summary.overview,
                    notes=meeting_seed.summary.notes,
                    source=meeting_seed.summary.source,
                )
            )

            for item_seed in meeting_seed.action_items:
                assignee_id = (
                    participants_by_name[item_seed.assignee_name].id
                    if item_seed.assignee_name is not None
                    else None
                )
                session.add(
                    ActionItem(
                        meeting_id=meeting.id,
                        assignee_id=assignee_id,
                        description=item_seed.description,
                        is_completed=item_seed.is_completed,
                        due_date=item_seed.due_date,
                        completed_at=item_seed.completed_at,
                    )
                )

            for chap_seed in meeting_seed.chapters:
                session.add(
                    MeetingChapter(
                        meeting_id=meeting.id,
                        title=chap_seed.title,
                        description=chap_seed.description,
                        start_ms=chap_seed.start_ms,
                        end_ms=chap_seed.end_ms,
                    )
                )

            for topic_seed in meeting_seed.key_topics:
                session.add(
                    KeyTopic(
                        meeting_id=meeting.id,
                        name=topic_seed.name,
                        description=topic_seed.description,
                        position=topic_seed.position,
                    )
                )

        session.add(
            SeedHistory(
                seed_key=SEED_KEY,
                version=SEED_VERSION,
                notes=f"Seeded {len(meetings)} initial meetings.",
            )
        )
        session.flush()

        if before_commit_hook is not None:
            before_commit_hook(session)

        session.commit()
    except Exception:
        session.rollback()
        raise

    return SeedReport(
        applied=True,
        seed_key=SEED_KEY,
        version=SEED_VERSION,
        counts=collect_table_counts(session),
    )

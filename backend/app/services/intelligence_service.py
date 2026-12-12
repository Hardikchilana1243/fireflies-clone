"""Service layer for deterministic meeting intelligence, summaries, topics, and chapters."""

import re

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.intelligence import (
    IntelligenceInput,
    IntelligenceParticipant,
    IntelligenceSegment,
    generate_meeting_intelligence,
)
from app.models import (
    ActionItem,
    KeyTopic,
    Meeting,
    MeetingChapter,
    MeetingSummary,
    TranscriptSegment,
)
from app.schemas.chapter import MeetingChapterCreate, MeetingChapterUpdate
from app.schemas.intelligence import IntelligenceRegenerateRequest
from app.schemas.key_topic import KeyTopicCreate, KeyTopicUpdate
from app.schemas.summary import MeetingSummaryUpdate
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
    get_meeting,
)


def _normalize_dedup_text(value: str) -> str:
    return re.sub(r"[^a-z0-9\s]", "", value.lower()).strip()


def _build_intelligence_input(meeting: Meeting) -> IntelligenceInput:
    """Build framework-independent IntelligenceInput from loaded ORM relationships."""
    participants_by_id = {p.id: p for p in meeting.participants}
    ordered_segments = sorted(
        meeting.transcript_segments, key=lambda seg: (seg.start_ms, seg.id)
    )

    return IntelligenceInput(
        title=meeting.title,
        meeting_date=meeting.meeting_date,
        duration_seconds=meeting.duration_seconds,
        participants=tuple(
            IntelligenceParticipant(id=p.id, name=p.name)
            for p in meeting.participants
        ),
        segments=tuple(
            IntelligenceSegment(
                participant_id=seg.participant_id,
                speaker_name=participants_by_id[seg.participant_id].name,
                start_ms=seg.start_ms,
                end_ms=seg.end_ms,
                text=seg.text,
            )
            for seg in ordered_segments
        ),
    )


def persist_generated_intelligence_for_meeting(
    db: Session,
    meeting: Meeting,
    *,
    include_action_items: bool = True,
    replace_existing: bool = False,
) -> None:
    """Generate and stage summary, topics, chapters, and optional tasks without committing.

    The caller owns the transaction boundary (``db.commit()`` / ``db.rollback()``).
    Existing action items are never deleted, reset, or overwritten.
    """
    intelligence_input = _build_intelligence_input(meeting)
    generated = generate_meeting_intelligence(intelligence_input)

    if replace_existing:
        if meeting.summary is not None:
            db.delete(meeting.summary)
        for topic in list(meeting.key_topics):
            db.delete(topic)
        for chapter in list(meeting.chapters):
            db.delete(chapter)
        db.flush()

    db.add(
        MeetingSummary(
            meeting_id=meeting.id,
            overview=generated.overview,
            notes=generated.notes,
            source="heuristic",
        )
    )

    for topic in generated.key_topics:
        db.add(
            KeyTopic(
                meeting_id=meeting.id,
                name=topic.name,
                description=topic.description,
                position=topic.position,
            )
        )

    for chapter in generated.chapters:
        db.add(
            MeetingChapter(
                meeting_id=meeting.id,
                title=chapter.title,
                description=chapter.description,
                start_ms=chapter.start_ms,
                end_ms=chapter.end_ms,
            )
        )

    if include_action_items and generated.action_items:
        existing_task_keys = {
            _normalize_dedup_text(task.description)
            for task in meeting.action_items
        }
        for task in generated.action_items:
            task_key = _normalize_dedup_text(task.description)
            if not task_key or task_key in existing_task_keys:
                continue
            existing_task_keys.add(task_key)
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    assignee_id=task.assignee_participant_id,
                    description=task.description,
                    is_completed=False,
                    due_date=task.due_date,
                    completed_at=None,
                )
            )


def get_meeting_summary(db: Session, meeting_id: int) -> MeetingSummary | None:
    """Return the persisted summary for a meeting, or None if none exists yet."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")
    return db.scalar(
        select(MeetingSummary).where(MeetingSummary.meeting_id == meeting_id)
    )


def update_meeting_summary(
    db: Session, meeting_id: int, payload: MeetingSummaryUpdate
) -> MeetingSummary:
    """Partially edit or create a meeting summary and set source='manual'."""
    fields_set = payload.model_fields_set
    if not fields_set:
        raise MeetingValidationError(
            "Provide at least one of 'overview' or 'notes' to update."
        )
    for field in ("overview", "notes"):
        if field in fields_set and getattr(payload, field) is None:
            raise MeetingValidationError(f"{field} cannot be null.")

    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    summary = db.scalar(
        select(MeetingSummary).where(MeetingSummary.meeting_id == meeting_id)
    )

    try:
        if summary is None:
            overview = (payload.overview or "").strip()
            notes = (payload.notes or "").strip()
            if not overview and not notes:
                raise MeetingValidationError(
                    "Provide non-empty overview or notes when creating a meeting summary."
                )
            summary = MeetingSummary(
                meeting_id=meeting_id,
                overview=overview,
                notes=notes,
                source="manual",
            )
            db.add(summary)
        else:
            if "overview" in fields_set and payload.overview is not None:
                summary.overview = payload.overview.strip()
            if "notes" in fields_set and payload.notes is not None:
                summary.notes = payload.notes.strip()
            summary.source = "manual"

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    refreshed = db.scalar(
        select(MeetingSummary).where(MeetingSummary.meeting_id == meeting_id)
    )
    assert refreshed is not None
    return refreshed


def list_key_topics(db: Session, meeting_id: int) -> list[KeyTopic]:
    """List key topics for a meeting ordered by position and id."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")
    stmt = (
        select(KeyTopic)
        .where(KeyTopic.meeting_id == meeting_id)
        .order_by(KeyTopic.position.asc(), KeyTopic.id.asc())
    )
    return list(db.scalars(stmt).all())


def _ensure_unique_topic_name(
    db: Session, meeting_id: int, name: str, *, exclude_topic_id: int | None = None
) -> None:
    existing = db.scalars(
        select(KeyTopic).where(KeyTopic.meeting_id == meeting_id)
    ).all()
    target_key = name.casefold()
    for topic in existing:
        if exclude_topic_id is not None and topic.id == exclude_topic_id:
            continue
        if topic.name.casefold() == target_key:
            raise MeetingConflictError(
                f"Key topic '{name}' already exists for meeting {meeting_id}."
            )


def create_key_topic(
    db: Session, meeting_id: int, payload: KeyTopicCreate
) -> KeyTopic:
    """Create a key topic for a meeting enforcing uniqueness and position."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")
    _ensure_unique_topic_name(db, meeting_id, payload.name)

    position = payload.position
    if position is None:
        max_pos = db.scalar(
            select(func.max(KeyTopic.position)).where(KeyTopic.meeting_id == meeting_id)
        )
        position = 0 if max_pos is None else int(max_pos) + 1

    try:
        topic = KeyTopic(
            meeting_id=meeting_id,
            name=payload.name,
            description=payload.description,
            position=position,
        )
        db.add(topic)
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.get(KeyTopic, topic.id)
    assert loaded is not None
    return loaded


def update_key_topic(
    db: Session, meeting_id: int, topic_id: int, payload: KeyTopicUpdate
) -> KeyTopic:
    """Partially update an existing key topic belonging to meeting_id."""
    fields_set = payload.model_fields_set
    for non_null in ("name", "position"):
        if non_null in fields_set and getattr(payload, non_null) is None:
            raise MeetingValidationError(f"{non_null} cannot be null.")

    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    topic = db.scalar(
        select(KeyTopic).where(
            KeyTopic.id == topic_id, KeyTopic.meeting_id == meeting_id
        )
    )
    if topic is None:
        raise MeetingNotFoundError(
            f"Key topic {topic_id} not found in meeting {meeting_id}."
        )

    if "name" in fields_set and payload.name is not None:
        _ensure_unique_topic_name(
            db, meeting_id, payload.name, exclude_topic_id=topic_id
        )

    try:
        if "name" in fields_set and payload.name is not None:
            topic.name = payload.name
        if "description" in fields_set:
            topic.description = payload.description
        if "position" in fields_set and payload.position is not None:
            topic.position = payload.position
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.get(KeyTopic, topic.id)
    assert loaded is not None
    return loaded


def delete_key_topic(db: Session, meeting_id: int, topic_id: int) -> None:
    """Delete a key topic belonging to meeting_id."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    topic = db.scalar(
        select(KeyTopic).where(
            KeyTopic.id == topic_id, KeyTopic.meeting_id == meeting_id
        )
    )
    if topic is None:
        raise MeetingNotFoundError(
            f"Key topic {topic_id} not found in meeting {meeting_id}."
        )

    try:
        db.delete(topic)
        db.commit()
    except Exception:
        db.rollback()
        raise


def list_chapters(db: Session, meeting_id: int) -> list[MeetingChapter]:
    """List chapters for a meeting ordered chronologically by start_ms and id."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")
    stmt = (
        select(MeetingChapter)
        .where(MeetingChapter.meeting_id == meeting_id)
        .order_by(MeetingChapter.start_ms.asc(), MeetingChapter.id.asc())
    )
    return list(db.scalars(stmt).all())


def _validate_chapter_bounds(
    *, meeting: Meeting, start_ms: int, end_ms: int | None
) -> None:
    if end_ms is not None and end_ms <= start_ms:
        raise MeetingValidationError("end_ms must be greater than start_ms.")
    max_ms = meeting.duration_seconds * 1000
    upper_ms = end_ms if end_ms is not None else start_ms
    if upper_ms > max_ms:
        raise MeetingValidationError(
            f"Chapter timestamp ({upper_ms}ms) exceeds meeting duration ({max_ms}ms). "
            f"Update duration_seconds via PATCH /api/v1/meetings/{meeting.id} first."
        )


def create_chapter(
    db: Session, meeting_id: int, payload: MeetingChapterCreate
) -> MeetingChapter:
    """Create a timestamped chapter within the meeting's duration bounds."""
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    _validate_chapter_bounds(
        meeting=meeting, start_ms=payload.start_ms, end_ms=payload.end_ms
    )

    try:
        chapter = MeetingChapter(
            meeting_id=meeting_id,
            title=payload.title,
            description=payload.description,
            start_ms=payload.start_ms,
            end_ms=payload.end_ms,
        )
        db.add(chapter)
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.get(MeetingChapter, chapter.id)
    assert loaded is not None
    return loaded


def update_chapter(
    db: Session, meeting_id: int, chapter_id: int, payload: MeetingChapterUpdate
) -> MeetingChapter:
    """Partially update an existing chapter belonging to meeting_id."""
    fields_set = payload.model_fields_set
    for non_null in ("title", "start_ms"):
        if non_null in fields_set and getattr(payload, non_null) is None:
            raise MeetingValidationError(f"{non_null} cannot be null.")

    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    chapter = db.scalar(
        select(MeetingChapter).where(
            MeetingChapter.id == chapter_id,
            MeetingChapter.meeting_id == meeting_id,
        )
    )
    if chapter is None:
        raise MeetingNotFoundError(
            f"Chapter {chapter_id} not found in meeting {meeting_id}."
        )

    new_start_ms = (
        payload.start_ms
        if "start_ms" in fields_set and payload.start_ms is not None
        else chapter.start_ms
    )
    new_end_ms = payload.end_ms if "end_ms" in fields_set else chapter.end_ms
    _validate_chapter_bounds(
        meeting=meeting, start_ms=new_start_ms, end_ms=new_end_ms
    )

    try:
        if "title" in fields_set and payload.title is not None:
            chapter.title = payload.title
        if "description" in fields_set:
            chapter.description = payload.description
        chapter.start_ms = new_start_ms
        chapter.end_ms = new_end_ms
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.get(MeetingChapter, chapter.id)
    assert loaded is not None
    return loaded


def delete_chapter(db: Session, meeting_id: int, chapter_id: int) -> None:
    """Delete a chapter belonging to meeting_id."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    chapter = db.scalar(
        select(MeetingChapter).where(
            MeetingChapter.id == chapter_id,
            MeetingChapter.meeting_id == meeting_id,
        )
    )
    if chapter is None:
        raise MeetingNotFoundError(
            f"Chapter {chapter_id} not found in meeting {meeting_id}."
        )

    try:
        db.delete(chapter)
        db.commit()
    except Exception:
        db.rollback()
        raise


def regenerate_meeting_intelligence(
    db: Session, meeting_id: int, payload: IntelligenceRegenerateRequest
) -> Meeting:
    """Explicitly regenerate summary, topics, and chapters from persisted transcript.

    - Requires ``confirm_overwrite=True`` when any summary, topics, or chapters exist.
    - Preserves all existing action items (never deletes, resets, or overwrites them).
    - Appends newly discovered non-duplicate tasks only if ``include_new_action_items=True``.
    """
    stmt = (
        select(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.transcript_segments).selectinload(
                TranscriptSegment.participant
            ),
            selectinload(Meeting.summary),
            selectinload(Meeting.action_items),
            selectinload(Meeting.chapters),
            selectinload(Meeting.key_topics),
        )
        .where(Meeting.id == meeting_id)
    )
    meeting = db.scalar(stmt)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    if not meeting.transcript_segments:
        raise MeetingValidationError(
            "Cannot regenerate intelligence because this meeting has no transcript segments."
        )

    existing_artifacts: list[str] = []
    if meeting.summary is not None:
        existing_artifacts.append("summary")
    if meeting.key_topics:
        existing_artifacts.append("key_topics")
    if meeting.chapters:
        existing_artifacts.append("chapters")

    if existing_artifacts and not payload.confirm_overwrite:
        raise MeetingConflictError(
            "Regeneration will replace existing "
            + ", ".join(existing_artifacts)
            + " (existing action items will be preserved). "
            "Resend with confirm_overwrite=true to proceed."
        )

    try:
        persist_generated_intelligence_for_meeting(
            db,
            meeting,
            include_action_items=payload.include_new_action_items,
            replace_existing=True,
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_meeting(db, meeting.id)

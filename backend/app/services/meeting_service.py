"""Service-layer business logic and SQLAlchemy queries for meetings."""

import math
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import ActionItem, KeyTopic, Meeting, Participant, TranscriptSegment
from app.schemas.meeting import (
    MeetingCreate,
    MeetingListItem,
    MeetingListResponse,
    MeetingSort,
    MeetingSource,
    MeetingUpdate,
)
from app.schemas.participant import (
    ParticipantDirectoryItem,
    ParticipantDirectoryResponse,
)
from app.schemas.search import (
    GlobalSearchResponse,
    GlobalSearchResultItem,
    GlobalSearchTranscriptSnippet,
    TopicDirectoryItem,
    TopicDirectoryResponse,
)


class MeetingNotFoundError(LookupError):
    """Raised when a requested meeting does not exist."""


class MeetingConflictError(ValueError):
    """Raised when an operation conflicts with relational or temporal integrity."""


class MeetingValidationError(ValueError):
    """Raised when query parameters or partial-update semantics are invalid."""


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcard characters so user input is matched literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def list_meetings(
    db: Session,
    *,
    search: str | None = None,
    participant: str | None = None,
    topic: str | None = None,
    source: MeetingSource | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    sort: MeetingSort = "newest",
    page: int = 1,
    page_size: int = 20,
) -> MeetingListResponse:
    """Return a paginated, filtered, recency-sorted list of meetings."""
    if date_from is not None and date_to is not None and date_from > date_to:
        raise MeetingValidationError("date_from cannot be later than date_to.")

    filters = []
    if search is not None and search.strip():
        escaped_search = _escape_like(search.strip())
        filters.append(Meeting.title.ilike(f"%{escaped_search}%", escape="\\"))

    if participant is not None and participant.strip():
        escaped_participant = _escape_like(participant.strip())
        filters.append(
            Meeting.participants.any(
                Participant.name.ilike(f"%{escaped_participant}%", escape="\\")
            )
        )

    if topic is not None and topic.strip():
        escaped_topic = _escape_like(topic.strip())
        filters.append(
            Meeting.key_topics.any(
                KeyTopic.name.ilike(f"%{escaped_topic}%", escape="\\")
            )
        )

    if source is not None:
        filters.append(Meeting.source == source)

    if date_from is not None:
        start_utc = datetime(
            date_from.year, date_from.month, date_from.day, tzinfo=timezone.utc
        )
        filters.append(Meeting.meeting_date >= start_utc)

    if date_to is not None:
        end_exclusive_utc = datetime(
            date_to.year, date_to.month, date_to.day, tzinfo=timezone.utc
        ) + timedelta(days=1)
        filters.append(Meeting.meeting_date < end_exclusive_utc)

    order_clauses = (
        (Meeting.meeting_date.desc(), Meeting.id.desc())
        if sort == "newest"
        else (Meeting.meeting_date.asc(), Meeting.id.asc())
    )

    total = int(
        db.scalar(select(func.count()).select_from(Meeting).where(*filters)) or 0
    )
    total_pages = math.ceil(total / page_size) if total > 0 else 0

    stmt = (
        select(Meeting)
        .options(selectinload(Meeting.participants))
        .where(*filters)
        .order_by(*order_clauses)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    meetings = db.scalars(stmt).all()

    return MeetingListResponse(
        items=[MeetingListItem.model_validate(m) for m in meetings],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def list_participants_directory(
    db: Session,
    *,
    search: str | None = None,
    limit: int = 100,
) -> ParticipantDirectoryResponse:
    """Return distinct normalized participants across all meetings for Filters lookup."""
    filters = []
    if search is not None and search.strip():
        escaped = _escape_like(search.strip())
        pattern = f"%{escaped}%"
        filters.append(
            or_(
                Participant.name.ilike(pattern, escape="\\"),
                Participant.email.ilike(pattern, escape="\\"),
            )
        )

    rows = db.execute(
        select(
            Participant.name,
            Participant.email,
            Participant.role,
            Participant.avatar_color,
            Participant.meeting_id,
        )
        .where(*filters)
        .order_by(Participant.id.asc())
    ).all()

    grouped: dict[str, dict[str, object]] = {}
    for name, email, role, avatar_color, meeting_id in rows:
        key = name.strip().lower()
        if not key:
            continue
        entry = grouped.get(key)
        if entry is None:
            grouped[key] = {
                "name": name.strip(),
                "email": email,
                "role": role,
                "avatar_color": avatar_color,
                "meeting_ids": {meeting_id},
            }
        else:
            meeting_ids = entry["meeting_ids"]
            assert isinstance(meeting_ids, set)
            meeting_ids.add(meeting_id)
            if entry["email"] is None and email is not None:
                entry["email"] = email
            if entry["role"] is None and role is not None:
                entry["role"] = role
            if entry["avatar_color"] is None and avatar_color is not None:
                entry["avatar_color"] = avatar_color

    sorted_items = [
        ParticipantDirectoryItem(
            name=str(entry["name"]),
            email=entry["email"] if isinstance(entry["email"], str) else None,
            role=entry["role"] if isinstance(entry["role"], str) else None,
            avatar_color=(
                entry["avatar_color"] if isinstance(entry["avatar_color"], str) else None
            ),
            meeting_count=len(entry["meeting_ids"])
            if isinstance(entry["meeting_ids"], set)
            else 0,
        )
        for entry in sorted(grouped.values(), key=lambda e: str(e["name"]).lower())
    ]

    total = len(sorted_items)
    return ParticipantDirectoryResponse(items=sorted_items[:limit], total=total)


def list_topics_directory(
    db: Session,
    *,
    search: str | None = None,
    limit: int = 100,
) -> TopicDirectoryResponse:
    """Return distinct normalized key topics across all persisted meetings."""
    filters = []
    if search is not None and search.strip():
        escaped = _escape_like(search.strip())
        filters.append(KeyTopic.name.ilike(f"%{escaped}%", escape="\\"))

    rows = db.execute(
        select(KeyTopic.name, KeyTopic.meeting_id)
        .where(*filters)
        .order_by(KeyTopic.id.asc())
    ).all()

    grouped: dict[str, dict[str, object]] = {}
    for raw_topic, meeting_id in rows:
        cleaned = raw_topic.strip()
        key = cleaned.lower()
        if not key:
            continue
        entry = grouped.get(key)
        if entry is None:
            grouped[key] = {
                "topic": cleaned,
                "meeting_ids": {meeting_id},
            }
        else:
            meeting_ids = entry["meeting_ids"]
            assert isinstance(meeting_ids, set)
            meeting_ids.add(meeting_id)

    sorted_items = [
        TopicDirectoryItem(
            topic=str(entry["topic"]),
            meeting_count=len(entry["meeting_ids"])
            if isinstance(entry["meeting_ids"], set)
            else 0,
        )
        for entry in sorted(
            grouped.values(),
            key=lambda e: (
                -(len(e["meeting_ids"]) if isinstance(e["meeting_ids"], set) else 0),
                str(e["topic"]).lower(),
            ),
        )
    ]

    return TopicDirectoryResponse(items=sorted_items[:limit], total=len(sorted_items))


def _build_snippet_excerpt(text: str, needle: str, max_len: int = 220) -> str:
    """Crop long segment text around the first literal match while keeping the match intact."""
    if len(text) <= max_len:
        return text
    lower_text = text.lower()
    lower_needle = needle.lower()
    idx = lower_text.find(lower_needle)
    if idx < 0:
        return f"{text[: max_len - 1].rstrip()}…"
    half_window = max(40, (max_len - len(needle)) // 2)
    start = max(0, idx - half_window)
    end = min(len(text), idx + len(needle) + half_window)
    prefix = "…" if start > 0 else ""
    suffix = "…" if end < len(text) else ""
    return f"{prefix}{text[start:end].strip()}{suffix}"


def global_search_meetings(
    db: Session,
    *,
    query: str,
    page: int = 1,
    page_size: int = 10,
) -> GlobalSearchResponse:
    """Search meeting titles and transcript segments across SQLite without duplicate meetings."""
    trimmed = query.strip()
    if not trimmed:
        raise MeetingValidationError("Search query cannot be blank.")

    escaped = _escape_like(trimmed)
    pattern = f"%{escaped}%"

    match_filter = or_(
        Meeting.title.ilike(pattern, escape="\\"),
        Meeting.transcript_segments.any(
            TranscriptSegment.text.ilike(pattern, escape="\\")
        ),
    )

    total = int(
        db.scalar(select(func.count()).select_from(Meeting).where(match_filter)) or 0
    )
    total_pages = math.ceil(total / page_size) if total > 0 else 0

    meetings = db.scalars(
        select(Meeting)
        .options(selectinload(Meeting.participants))
        .where(match_filter)
        .order_by(Meeting.meeting_date.desc(), Meeting.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    meeting_ids = [m.id for m in meetings]
    matching_segments_by_meeting: dict[int, list[TranscriptSegment]] = {
        mid: [] for mid in meeting_ids
    }

    if meeting_ids:
        matched_segments = db.scalars(
            select(TranscriptSegment)
            .options(selectinload(TranscriptSegment.participant))
            .where(
                TranscriptSegment.meeting_id.in_(meeting_ids),
                TranscriptSegment.text.ilike(pattern, escape="\\"),
            )
            .order_by(
                TranscriptSegment.meeting_id.asc(),
                TranscriptSegment.start_ms.asc(),
                TranscriptSegment.id.asc(),
            )
        ).all()
        for seg in matched_segments:
            matching_segments_by_meeting[seg.meeting_id].append(seg)

    lowered_query = trimmed.lower()
    items: list[GlobalSearchResultItem] = []
    for meeting in meetings:
        seg_hits = matching_segments_by_meeting.get(meeting.id, [])
        snippets = [
            GlobalSearchTranscriptSnippet(
                segment_id=seg.id,
                start_ms=seg.start_ms,
                end_ms=seg.end_ms,
                speaker_name=seg.participant.name if seg.participant else None,
                text=_build_snippet_excerpt(seg.text, trimmed),
            )
            for seg in seg_hits[:3]
        ]
        items.append(
            GlobalSearchResultItem(
                id=meeting.id,
                title=meeting.title,
                meeting_date=meeting.meeting_date,
                duration_seconds=meeting.duration_seconds,
                source=meeting.source,  # type: ignore[arg-type]
                title_match=lowered_query in meeting.title.lower(),
                transcript_match_count=len(seg_hits),
                snippets=snippets,
                participants=[
                    p  # type: ignore[misc]
                    for p in meeting.participants
                ],
            )
        )

    return GlobalSearchResponse(
        query=trimmed,
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_meeting(db: Session, meeting_id: int) -> Meeting:
    """Fetch a meeting with all workspace relationships eager-loaded."""
    stmt = (
        select(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.transcript_segments).selectinload(
                TranscriptSegment.participant
            ),
            selectinload(Meeting.summary),
            selectinload(Meeting.action_items).selectinload(ActionItem.assignee),
            selectinload(Meeting.chapters),
            selectinload(Meeting.key_topics),
        )
        .where(Meeting.id == meeting_id)
    )
    meeting = db.scalar(stmt)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")
    return meeting


def create_meeting(db: Session, payload: MeetingCreate) -> Meeting:
    """Create a manual meeting and its initial participants in one transaction."""
    try:
        meeting = Meeting(
            title=payload.title,
            description=payload.description,
            meeting_date=payload.meeting_date,
            duration_seconds=payload.duration_seconds,
            media_url=payload.media_url,
            media_type=payload.media_type,
            source="manual",
        )
        db.add(meeting)
        db.flush()

        for p_in in payload.participants:
            db.add(
                Participant(
                    meeting_id=meeting.id,
                    name=p_in.name,
                    email=p_in.email,
                    role=p_in.role,
                    avatar_color=p_in.avatar_color,
                )
            )

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_meeting(db, meeting.id)


def update_meeting(db: Session, meeting_id: int, payload: MeetingUpdate) -> Meeting:
    """Partially update meeting metadata and optionally synchronize participants."""
    fields_set = payload.model_fields_set
    for non_null_field in ("title", "meeting_date", "duration_seconds", "participants"):
        if non_null_field in fields_set and getattr(payload, non_null_field) is None:
            raise MeetingValidationError(f"{non_null_field} cannot be null.")

    meeting = db.scalar(
        select(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.transcript_segments),
            selectinload(Meeting.action_items),
            selectinload(Meeting.chapters),
        )
        .where(Meeting.id == meeting_id)
    )
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    try:
        if "duration_seconds" in fields_set:
            assert payload.duration_seconds is not None
            new_duration_ms = payload.duration_seconds * 1000
            for seg in meeting.transcript_segments:
                if seg.end_ms > new_duration_ms:
                    raise MeetingConflictError(
                        f"duration_seconds ({payload.duration_seconds}s) cannot be shorter than "
                        f"existing transcript end timestamp ({seg.end_ms}ms)."
                    )
            for chapter in meeting.chapters:
                chapter_bound_ms = (
                    chapter.end_ms if chapter.end_ms is not None else chapter.start_ms
                )
                if chapter_bound_ms > new_duration_ms:
                    raise MeetingConflictError(
                        f"duration_seconds ({payload.duration_seconds}s) cannot be shorter than "
                        f"existing chapter timestamp ({chapter_bound_ms}ms)."
                    )
            meeting.duration_seconds = payload.duration_seconds

        if "title" in fields_set:
            assert payload.title is not None
            meeting.title = payload.title
        if "description" in fields_set:
            meeting.description = payload.description
        if "meeting_date" in fields_set:
            assert payload.meeting_date is not None
            meeting.meeting_date = payload.meeting_date
        if "media_url" in fields_set:
            meeting.media_url = payload.media_url
        if "media_type" in fields_set:
            meeting.media_type = payload.media_type

        if "participants" in fields_set:
            assert payload.participants is not None
            existing_by_id = {p.id: p for p in meeting.participants}
            seen_ids: set[int] = set()

            for p_item in payload.participants:
                p_fields = p_item.model_fields_set
                if p_item.id is not None:
                    if p_item.id in seen_ids:
                        raise MeetingValidationError(
                            f"Duplicate participant id {p_item.id} in participants list."
                        )
                    if p_item.id not in existing_by_id:
                        raise MeetingConflictError(
                            f"Participant id={p_item.id} does not belong to meeting {meeting_id}."
                        )
                    seen_ids.add(p_item.id)
                    existing_p = existing_by_id[p_item.id]
                    if "name" in p_fields:
                        if p_item.name is None:
                            raise MeetingValidationError("Participant name cannot be null.")
                        existing_p.name = p_item.name
                    if "email" in p_fields:
                        existing_p.email = p_item.email
                    if "role" in p_fields:
                        existing_p.role = p_item.role
                    if "avatar_color" in p_fields:
                        existing_p.avatar_color = p_item.avatar_color
                else:
                    if p_item.name is None:
                        raise MeetingValidationError(
                            "New participants must provide a non-blank name."
                        )
                    db.add(
                        Participant(
                            meeting_id=meeting.id,
                            name=p_item.name,
                            email=p_item.email,
                            role=p_item.role,
                            avatar_color=p_item.avatar_color,
                        )
                    )

            removed_participants = [
                p for pid, p in existing_by_id.items() if pid not in seen_ids
            ]
            if removed_participants:
                speaker_ids = {seg.participant_id for seg in meeting.transcript_segments}
                for rem in removed_participants:
                    if rem.id in speaker_ids:
                        raise MeetingConflictError(
                            f"Cannot remove participant '{rem.name}' (id={rem.id}) because they "
                            "are referenced by transcript segments."
                        )
                removed_ids = {rem.id for rem in removed_participants}
                for task in meeting.action_items:
                    if task.assignee_id in removed_ids:
                        task.assignee_id = None
                db.flush()
                for rem in removed_participants:
                    db.delete(rem)

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_meeting(db, meeting.id)


def delete_meeting(db: Session, meeting_id: int) -> None:
    """Delete a meeting and cascade-remove all owned content."""
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    try:
        db.delete(meeting)
        db.commit()
    except Exception:
        db.rollback()
        raise

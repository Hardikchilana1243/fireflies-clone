"""Transactional transcript import and segment management services."""

from collections.abc import Callable
from datetime import datetime
from pathlib import Path
from typing import Literal

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Meeting, Participant, TranscriptSegment
from app.parsers import (
    MAX_UPLOAD_FILE_BYTES,
    TranscriptLimitError,
    TranscriptParseError,
    parse_transcript,
)
from app.schemas.transcript import TranscriptSegmentCreate, TranscriptSegmentUpdate
from app.services.intelligence_service import persist_generated_intelligence_for_meeting
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
    _escape_like,
    get_meeting,
)

ALLOWED_UPLOAD_EXTENSIONS = {".txt", ".vtt"}
DISALLOWED_MIME_PREFIXES = ("audio/", "video/", "image/")
DISALLOWED_EXACT_MIMES = {
    "application/pdf",
    "application/zip",
    "application/x-msdownload",
    "application/json",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
UPLOAD_READ_CHUNK_BYTES = 64 * 1024  # 64 KB


class PayloadTooLargeError(ValueError):
    """Raised when uploaded file bytes or transcript size exceeds limits (HTTP 413)."""


class UnsupportedFileTypeError(ValueError):
    """Raised when an uploaded file has an unsupported extension, MIME, or binary content (HTTP 415)."""


def _read_bounded_upload_text(file: UploadFile) -> str:
    """Validate file type/content and read bounded UTF-8 text without disk storage."""
    filename = (file.filename or "").strip()
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise UnsupportedFileTypeError(
            "Unsupported file extension. Only .txt (and optional .vtt) transcript files are accepted."
        )

    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type and (
        content_type.startswith(DISALLOWED_MIME_PREFIXES)
        or content_type in DISALLOWED_EXACT_MIMES
    ):
        raise UnsupportedFileTypeError(
            f"Unsupported content type '{content_type}'. Upload a plain text transcript file."
        )

    chunks: list[bytes] = []
    total_bytes = 0
    while True:
        chunk = file.file.read(UPLOAD_READ_CHUNK_BYTES)
        if not chunk:
            break
        total_bytes += len(chunk)
        if total_bytes > MAX_UPLOAD_FILE_BYTES:
            raise PayloadTooLargeError(
                f"Uploaded file exceeds the {MAX_UPLOAD_FILE_BYTES // (1024 * 1024)} MB limit."
            )
        chunks.append(chunk)

    raw_bytes = b"".join(chunks)
    if not raw_bytes.strip():
        raise MeetingValidationError("Uploaded transcript file must not be empty.")

    # Inspect actual content bytes rather than trusting filename or MIME type alone
    if b"\x00" in raw_bytes or raw_bytes.startswith((b"%PDF-", b"PK\x03\x04", b"\x89PNG")):
        raise UnsupportedFileTypeError(
            "Uploaded file appears to contain binary or non-text content."
        )

    try:
        return raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise MeetingValidationError(
            "Uploaded file must be valid UTF-8 encoded text."
        ) from exc


def import_meeting_from_text(
    db: Session,
    *,
    title: str,
    description: str | None,
    meeting_date: datetime,
    transcript_text: str,
    source: Literal["manual", "uploaded"] = "manual",
    before_commit_hook: Callable[[Session], None] | None = None,
) -> Meeting:
    """Parse transcript text and persist meeting, participants, and segments in one transaction.

    Phase 7 integration point: summary, key topics, chapters, and action items
    generation will plug into this single transaction right before ``db.commit()``.
    """
    try:
        parsed = parse_transcript(transcript_text)
    except TranscriptLimitError as exc:
        raise PayloadTooLargeError(str(exc)) from exc
    except TranscriptParseError as exc:
        raise MeetingValidationError(str(exc)) from exc

    try:
        meeting = Meeting(
            title=title,
            description=description,
            meeting_date=meeting_date,
            duration_seconds=parsed.duration_seconds,
            media_url=None,
            media_type=None,
            source=source,
        )
        db.add(meeting)
        db.flush()

        participant_id_by_name: dict[str, int] = {}
        for p_parsed in parsed.participants:
            participant = Participant(
                meeting_id=meeting.id,
                name=p_parsed.name,
                avatar_color=p_parsed.avatar_color,
            )
            db.add(participant)
            db.flush()
            participant_id_by_name[p_parsed.name] = participant.id

        for seg in parsed.segments:
            db.add(
                TranscriptSegment(
                    meeting_id=meeting.id,
                    participant_id=participant_id_by_name[seg.speaker_name],
                    start_ms=seg.start_ms,
                    end_ms=seg.end_ms,
                    text=seg.text,
                )
            )

        db.flush()
        db.expire(meeting)
        loaded_meeting = db.scalar(
            select(Meeting)
            .options(
                selectinload(Meeting.participants),
                selectinload(Meeting.transcript_segments),
                selectinload(Meeting.summary),
                selectinload(Meeting.action_items),
                selectinload(Meeting.chapters),
                selectinload(Meeting.key_topics),
            )
            .where(Meeting.id == meeting.id)
        )
        assert loaded_meeting is not None
        persist_generated_intelligence_for_meeting(
            db,
            loaded_meeting,
            include_action_items=True,
            replace_existing=False,
        )
        db.flush()

        if before_commit_hook is not None:
            before_commit_hook(db)

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_meeting(db, meeting.id)


def import_meeting_from_file(
    db: Session,
    *,
    title: str,
    description: str | None,
    meeting_date: datetime,
    file: UploadFile,
    before_commit_hook: Callable[[Session], None] | None = None,
) -> Meeting:
    """Read bounded UTF-8 transcript upload and import transactionally with source='uploaded'."""
    transcript_text = _read_bounded_upload_text(file)
    return import_meeting_from_text(
        db,
        title=title,
        description=description,
        meeting_date=meeting_date,
        transcript_text=transcript_text,
        source="uploaded",
        before_commit_hook=before_commit_hook,
    )


def list_transcript_segments(
    db: Session,
    meeting_id: int,
    *,
    search: str | None = None,
) -> list[TranscriptSegment]:
    """Return chronological transcript segments for a meeting, optionally filtered by literal substring."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    stmt = (
        select(TranscriptSegment)
        .options(selectinload(TranscriptSegment.participant))
        .where(TranscriptSegment.meeting_id == meeting_id)
        .order_by(TranscriptSegment.start_ms.asc(), TranscriptSegment.id.asc())
    )
    if search is not None and search.strip():
        escaped = _escape_like(search.strip())
        stmt = stmt.where(TranscriptSegment.text.ilike(f"%{escaped}%", escape="\\"))

    return list(db.scalars(stmt).all())


def _get_meeting_participant(
    db: Session, meeting_id: int, participant_id: int
) -> Participant:
    participant = db.get(Participant, participant_id)
    if participant is None or participant.meeting_id != meeting_id:
        raise MeetingConflictError(
            f"Participant id={participant_id} does not belong to meeting {meeting_id}."
        )
    return participant


def _validate_segment_against_duration(
    *, end_ms: int, meeting: Meeting
) -> None:
    max_duration_ms = meeting.duration_seconds * 1000
    if end_ms > max_duration_ms:
        raise MeetingValidationError(
            f"Segment end_ms ({end_ms}ms) exceeds meeting duration ({max_duration_ms}ms). "
            f"Update duration_seconds via PATCH /api/v1/meetings/{meeting.id} first."
        )


def create_transcript_segment(
    db: Session, meeting_id: int, payload: TranscriptSegmentCreate
) -> TranscriptSegment:
    """Add a new transcript segment to an existing meeting."""
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    _get_meeting_participant(db, meeting_id, payload.participant_id)
    _validate_segment_against_duration(end_ms=payload.end_ms, meeting=meeting)

    try:
        segment = TranscriptSegment(
            meeting_id=meeting_id,
            participant_id=payload.participant_id,
            start_ms=payload.start_ms,
            end_ms=payload.end_ms,
            text=payload.text,
        )
        db.add(segment)
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.scalar(
        select(TranscriptSegment)
        .options(selectinload(TranscriptSegment.participant))
        .where(TranscriptSegment.id == segment.id)
    )
    assert loaded is not None
    return loaded


def update_transcript_segment(
    db: Session,
    meeting_id: int,
    segment_id: int,
    payload: TranscriptSegmentUpdate,
) -> TranscriptSegment:
    """Partially update an existing transcript segment without altering derived content."""
    fields_set = payload.model_fields_set
    for non_null_field in ("participant_id", "start_ms", "end_ms", "text"):
        if non_null_field in fields_set and getattr(payload, non_null_field) is None:
            raise MeetingValidationError(f"{non_null_field} cannot be null.")

    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    segment = db.scalar(
        select(TranscriptSegment)
        .options(selectinload(TranscriptSegment.participant))
        .where(
            TranscriptSegment.id == segment_id,
            TranscriptSegment.meeting_id == meeting_id,
        )
    )
    if segment is None:
        raise MeetingNotFoundError(
            f"Transcript segment {segment_id} not found in meeting {meeting_id}."
        )

    new_participant_id = (
        payload.participant_id
        if "participant_id" in fields_set and payload.participant_id is not None
        else segment.participant_id
    )
    new_start_ms = (
        payload.start_ms
        if "start_ms" in fields_set and payload.start_ms is not None
        else segment.start_ms
    )
    new_end_ms = (
        payload.end_ms
        if "end_ms" in fields_set and payload.end_ms is not None
        else segment.end_ms
    )

    if new_participant_id != segment.participant_id:
        _get_meeting_participant(db, meeting_id, new_participant_id)
    if new_end_ms <= new_start_ms:
        raise MeetingValidationError("end_ms must be greater than start_ms.")
    _validate_segment_against_duration(end_ms=new_end_ms, meeting=meeting)

    try:
        segment.participant_id = new_participant_id
        segment.start_ms = new_start_ms
        segment.end_ms = new_end_ms
        if "text" in fields_set and payload.text is not None:
            segment.text = payload.text
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    loaded = db.scalar(
        select(TranscriptSegment)
        .options(selectinload(TranscriptSegment.participant))
        .where(TranscriptSegment.id == segment.id)
    )
    assert loaded is not None
    return loaded


def delete_transcript_segment(db: Session, meeting_id: int, segment_id: int) -> None:
    """Delete a single transcript segment while preserving meeting, speakers, and notes."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    segment = db.scalar(
        select(TranscriptSegment).where(
            TranscriptSegment.id == segment_id,
            TranscriptSegment.meeting_id == meeting_id,
        )
    )
    if segment is None:
        raise MeetingNotFoundError(
            f"Transcript segment {segment_id} not found in meeting {meeting_id}."
        )

    try:
        db.delete(segment)
        db.commit()
    except Exception:
        db.rollback()
        raise

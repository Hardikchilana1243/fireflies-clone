"""Versioned REST endpoints for meeting transcript retrieval and segment CRUD."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.transcript import (
    TranscriptSegmentCreate,
    TranscriptSegmentResponse,
    TranscriptSegmentUpdate,
)
from app.services import transcript_service
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings/{meeting_id}/transcript", tags=["transcripts"])


@router.get(
    "",
    response_model=list[TranscriptSegmentResponse],
    summary="List meeting transcript segments",
    description=(
        "Return transcript segments ordered chronologically by start_ms and id, "
        "with optional literal case-insensitive substring search."
    ),
)
def list_transcript_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=255)] = None,
) -> list[TranscriptSegmentResponse]:
    try:
        segments = transcript_service.list_transcript_segments(
            db, meeting_id, search=search
        )
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return [TranscriptSegmentResponse.model_validate(seg) for seg in segments]


@router.post(
    "",
    response_model=TranscriptSegmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add transcript segment",
    description="Create a speaker-attributed transcript segment within meeting duration bounds.",
)
def create_transcript_segment_endpoint(
    meeting_id: int,
    payload: TranscriptSegmentCreate,
    db: Annotated[Session, Depends(get_db)],
) -> TranscriptSegmentResponse:
    try:
        segment = transcript_service.create_transcript_segment(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return TranscriptSegmentResponse.model_validate(segment)


@router.patch(
    "/{segment_id}",
    response_model=TranscriptSegmentResponse,
    summary="Update transcript segment",
    description=(
        "Partially edit segment text, timestamps, or same-meeting speaker. "
        "Existing summaries and action items are preserved."
    ),
)
def update_transcript_segment_endpoint(
    meeting_id: int,
    segment_id: int,
    payload: TranscriptSegmentUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> TranscriptSegmentResponse:
    try:
        segment = transcript_service.update_transcript_segment(
            db, meeting_id, segment_id, payload
        )
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return TranscriptSegmentResponse.model_validate(segment)


@router.delete(
    "/{segment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete transcript segment",
    description="Delete one transcript segment while preserving meeting, speakers, and derived notes.",
)
def delete_transcript_segment_endpoint(
    meeting_id: int,
    segment_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    try:
        transcript_service.delete_transcript_segment(db, meeting_id, segment_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

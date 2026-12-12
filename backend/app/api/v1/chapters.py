"""Versioned REST endpoints for meeting chapters CRUD."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.chapter import (
    MeetingChapterCreate,
    MeetingChapterResponse,
    MeetingChapterUpdate,
)
from app.services import intelligence_service
from app.services.meeting_service import (
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings/{meeting_id}/chapters", tags=["chapters"])


@router.get(
    "",
    response_model=list[MeetingChapterResponse],
    summary="List meeting chapters",
    description="Return chapters ordered chronologically by start_ms and id.",
)
def list_chapters_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> list[MeetingChapterResponse]:
    try:
        chapters = intelligence_service.list_chapters(db, meeting_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return [MeetingChapterResponse.model_validate(c) for c in chapters]


@router.post(
    "",
    response_model=MeetingChapterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add meeting chapter",
    description="Create a chronological chapter marker within meeting duration bounds.",
)
def create_chapter_endpoint(
    meeting_id: int,
    payload: MeetingChapterCreate,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingChapterResponse:
    try:
        chapter = intelligence_service.create_chapter(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingChapterResponse.model_validate(chapter)


@router.patch(
    "/{chapter_id}",
    response_model=MeetingChapterResponse,
    summary="Update meeting chapter",
    description="Partially update chapter title, description, or millisecond bounds.",
)
def update_chapter_endpoint(
    meeting_id: int,
    chapter_id: int,
    payload: MeetingChapterUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingChapterResponse:
    try:
        chapter = intelligence_service.update_chapter(
            db, meeting_id, chapter_id, payload
        )
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingChapterResponse.model_validate(chapter)


@router.delete(
    "/{chapter_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete meeting chapter",
    description="Delete a chapter from a meeting.",
)
def delete_chapter_endpoint(
    meeting_id: int,
    chapter_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    try:
        intelligence_service.delete_chapter(db, meeting_id, chapter_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

"""Versioned REST endpoints for meetings library, detail, creation, editing, and deletion."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.meeting import (
    MeetingCreate,
    MeetingDetail,
    MeetingListResponse,
    MeetingSort,
    MeetingSource,
    MeetingUpdate,
)
from app.schemas.participant import ParticipantDirectoryResponse
from app.schemas.search import GlobalSearchResponse, TopicDirectoryResponse
from app.services import meeting_service
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings", tags=["meetings"])


@router.get(
    "",
    response_model=MeetingListResponse,
    summary="List meetings",
    description=(
        "List meetings with case-insensitive title search, participant name filtering, "
        "optional source filtering (seeded/manual/uploaded), UTC calendar date range filtering "
        "(inclusive date_to), recency sorting, and pagination."
    ),
)
def list_meetings_endpoint(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=255)] = None,
    participant: Annotated[str | None, Query(max_length=150)] = None,
    topic: Annotated[str | None, Query(max_length=120)] = None,
    source: MeetingSource | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    sort: MeetingSort = "newest",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> MeetingListResponse:
    try:
        return meeting_service.list_meetings(
            db,
            search=search,
            participant=participant,
            topic=topic,
            source=source,
            date_from=date_from,
            date_to=date_to,
            sort=sort,
            page=page,
            page_size=page_size,
        )
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc


@router.get(
    "/participants",
    response_model=ParticipantDirectoryResponse,
    summary="List distinct participants across all meetings",
    description=(
        "Return distinct participants normalized by case-insensitive display name across all "
        "persisted meetings so library filters can display the complete participant directory "
        "independently of pagination."
    ),
)
def list_participants_directory_endpoint(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=150)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
) -> ParticipantDirectoryResponse:
    return meeting_service.list_participants_directory(
        db,
        search=search,
        limit=limit,
    )


@router.get(
    "/topics",
    response_model=TopicDirectoryResponse,
    summary="List distinct key topics across all meetings",
    description=(
        "Return distinct normalized key topics across persisted meetings so library filters "
        "can browse and search topic labels independently of pagination."
    ),
)
def list_topics_directory_endpoint(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=120)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
) -> TopicDirectoryResponse:
    return meeting_service.list_topics_directory(
        db,
        search=search,
        limit=limit,
    )


@router.get(
    "/search",
    response_model=GlobalSearchResponse,
    summary="Search across meeting titles and transcript segments",
    description=(
        "Case-insensitive literal keyword or phrase search across meeting titles and transcript "
        "segments with server-side pagination, deduplicated meeting rows, speaker labels, and "
        "segment timestamps."
    ),
)
def global_search_meetings_endpoint(
    db: Annotated[Session, Depends(get_db)],
    q: Annotated[str, Query(min_length=1, max_length=255)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 10,
) -> GlobalSearchResponse:
    try:
        return meeting_service.global_search_meetings(
            db,
            query=q,
            page=page,
            page_size=page_size,
        )
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc


@router.get(
    "/{meeting_id}",
    response_model=MeetingDetail,
    summary="Get meeting detail",
    description=(
        "Retrieve full meeting metadata, participants, ordered transcript segments with speakers, "
        "summary, action items, chapters, and key topics."
    ),
)
def get_meeting_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingDetail:
    try:
        meeting = meeting_service.get_meeting(db, meeting_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return MeetingDetail.model_validate(meeting)


@router.post(
    "",
    response_model=MeetingDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Create manual meeting",
    description="Create a manual meeting record with metadata and optional participants.",
)
def create_meeting_endpoint(
    payload: MeetingCreate,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingDetail:
    meeting = meeting_service.create_meeting(db, payload)
    return MeetingDetail.model_validate(meeting)


@router.patch(
    "/{meeting_id}",
    response_model=MeetingDetail,
    summary="Update meeting metadata and participants",
    description=(
        "Partially update meeting metadata and optionally synchronize participants "
        "(updating existing IDs in place, adding new ones, and safely removing eligible ones)."
    ),
)
def update_meeting_endpoint(
    meeting_id: int,
    payload: MeetingUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingDetail:
    try:
        meeting = meeting_service.update_meeting(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingDetail.model_validate(meeting)


@router.delete(
    "/{meeting_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete meeting",
    description="Delete a meeting and cascade-remove all owned records while preserving seed history.",
)
def delete_meeting_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    try:
        meeting_service.delete_meeting(db, meeting_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

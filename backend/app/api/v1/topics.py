"""Versioned REST endpoints for meeting key topics CRUD."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.key_topic import KeyTopicCreate, KeyTopicResponse, KeyTopicUpdate
from app.services import intelligence_service
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings/{meeting_id}/topics", tags=["topics"])


@router.get(
    "",
    response_model=list[KeyTopicResponse],
    summary="List meeting key topics",
    description="Return key topics ordered deterministically by position and id.",
)
def list_topics_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> list[KeyTopicResponse]:
    try:
        topics = intelligence_service.list_key_topics(db, meeting_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return [KeyTopicResponse.model_validate(t) for t in topics]


@router.post(
    "",
    response_model=KeyTopicResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add key topic",
    description="Add a unique key topic to a meeting.",
)
def create_topic_endpoint(
    meeting_id: int,
    payload: KeyTopicCreate,
    db: Annotated[Session, Depends(get_db)],
) -> KeyTopicResponse:
    try:
        topic = intelligence_service.create_key_topic(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    return KeyTopicResponse.model_validate(topic)


@router.patch(
    "/{topic_id}",
    response_model=KeyTopicResponse,
    summary="Update key topic",
    description="Partially update a meeting's key topic name, description, or position.",
)
def update_topic_endpoint(
    meeting_id: int,
    topic_id: int,
    payload: KeyTopicUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> KeyTopicResponse:
    try:
        topic = intelligence_service.update_key_topic(db, meeting_id, topic_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return KeyTopicResponse.model_validate(topic)


@router.delete(
    "/{topic_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete key topic",
    description="Delete a key topic from a meeting.",
)
def delete_topic_endpoint(
    meeting_id: int,
    topic_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    try:
        intelligence_service.delete_key_topic(db, meeting_id, topic_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

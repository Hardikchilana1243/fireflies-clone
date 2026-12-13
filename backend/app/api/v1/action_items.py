"""Versioned REST endpoints for action item listing, CRUD, assignment, and completion."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.action_item import (
    ActionItemCreate,
    ActionItemFeedResponse,
    ActionItemResponse,
    ActionItemStatusFilter,
    ActionItemUpdate,
)
from app.schemas.common import MeetingSource
from app.services import action_item_service
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(tags=["action-items"])


@router.get(
    "/action-items",
    response_model=ActionItemFeedResponse,
    summary="List action items across all meetings",
    description=(
        "Return a paginated feed of action items across all persisted meetings, "
        "enriched with parent meeting title, date, and source."
    ),
)
def list_all_action_items_endpoint(
    db: Annotated[Session, Depends(get_db)],
    status_filter: Annotated[ActionItemStatusFilter, Query(alias="status")] = "all",
    source: MeetingSource | None = None,
    search: Annotated[str | None, Query(max_length=255)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=200)] = 50,
) -> ActionItemFeedResponse:
    return action_item_service.list_all_action_items(
        db,
        status_filter=status_filter,
        source=source,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/meetings/{meeting_id}/action-items",
    response_model=list[ActionItemResponse],
    summary="List meeting action items",
    description=(
        "Return action items for a meeting ordered by id, with optional status "
        "('all', 'pending', 'completed') and assignee_id filters."
    ),
)
def list_action_items_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
    status_filter: Annotated[ActionItemStatusFilter, Query(alias="status")] = "all",
    assignee_id: Annotated[int | None, Query(gt=0)] = None,
) -> list[ActionItemResponse]:
    try:
        items = action_item_service.list_action_items(
            db,
            meeting_id,
            status_filter=status_filter,
            assignee_id=assignee_id,
        )
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return [ActionItemResponse.model_validate(item) for item in items]


@router.post(
    "/meetings/{meeting_id}/action-items",
    response_model=ActionItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create action item",
    description="Create a new incomplete action item inside a meeting.",
)
def create_action_item_endpoint(
    meeting_id: int,
    payload: ActionItemCreate,
    db: Annotated[Session, Depends(get_db)],
) -> ActionItemResponse:
    try:
        item = action_item_service.create_action_item(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    return ActionItemResponse.model_validate(item)


@router.get(
    "/action-items/{action_item_id}",
    response_model=ActionItemResponse,
    summary="Get action item",
    description="Retrieve a single action item with nested assignee metadata.",
)
def get_action_item_endpoint(
    action_item_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> ActionItemResponse:
    try:
        item = action_item_service.get_action_item(db, action_item_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return ActionItemResponse.model_validate(item)


@router.patch(
    "/action-items/{action_item_id}",
    response_model=ActionItemResponse,
    summary="Update, assign, complete, or reopen action item",
    description=(
        "Partially update description, assignee_id, due_date, or is_completed. "
        "Automatically manages completed_at on completion and reopening."
    ),
)
def update_action_item_endpoint(
    action_item_id: int,
    payload: ActionItemUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> ActionItemResponse:
    try:
        item = action_item_service.update_action_item(db, action_item_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return ActionItemResponse.model_validate(item)


@router.delete(
    "/action-items/{action_item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete action item",
    description="Delete a single action item while preserving its meeting and related records.",
)
def delete_action_item_endpoint(
    action_item_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    try:
        action_item_service.delete_action_item(db, action_item_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

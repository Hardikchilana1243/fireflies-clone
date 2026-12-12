"""Versioned REST endpoints for meeting summary retrieval and editing."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.summary import MeetingSummaryResponse, MeetingSummaryUpdate
from app.services import intelligence_service
from app.services.meeting_service import (
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings/{meeting_id}/summary", tags=["summaries"])


@router.get(
    "",
    response_model=MeetingSummaryResponse | None,
    summary="Get meeting summary",
    description="Return the persisted meeting summary, or null if the meeting has no summary yet.",
)
def get_summary_endpoint(
    meeting_id: int,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingSummaryResponse | None:
    try:
        summary = intelligence_service.get_meeting_summary(db, meeting_id)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    if summary is None:
        return None
    return MeetingSummaryResponse.model_validate(summary)


@router.patch(
    "",
    response_model=MeetingSummaryResponse,
    summary="Update or create meeting summary",
    description=(
        "Partially edit overview and/or notes (creating a summary if none exists) "
        "and mark source='manual'."
    ),
)
def update_summary_endpoint(
    meeting_id: int,
    payload: MeetingSummaryUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingSummaryResponse:
    try:
        summary = intelligence_service.update_meeting_summary(db, meeting_id, payload)
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingSummaryResponse.model_validate(summary)

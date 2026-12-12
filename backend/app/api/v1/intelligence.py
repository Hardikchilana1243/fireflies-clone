"""Versioned REST endpoint for explicit meeting intelligence regeneration."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.intelligence import IntelligenceRegenerateRequest
from app.schemas.meeting import MeetingDetail
from app.services import intelligence_service
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)

router = APIRouter(prefix="/meetings/{meeting_id}/intelligence", tags=["intelligence"])


@router.post(
    "/regenerate",
    response_model=MeetingDetail,
    summary="Explicitly regenerate meeting intelligence",
    description=(
        "Regenerate summary, key topics, and chapters from the persisted transcript. "
        "Requires confirm_overwrite=true when summary, topics, or chapters already exist. "
        "Existing action items are always preserved; newly extracted tasks are appended only when "
        "include_new_action_items=true."
    ),
)
def regenerate_intelligence_endpoint(
    meeting_id: int,
    payload: IntelligenceRegenerateRequest,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingDetail:
    try:
        meeting = intelligence_service.regenerate_meeting_intelligence(
            db, meeting_id, payload
        )
    except MeetingNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except MeetingConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingDetail.model_validate(meeting)

"""Versioned REST endpoints for pasted and uploaded transcript ingestion."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.meeting import MeetingDetail
from app.schemas.transcript_import import (
    TranscriptImportMetadata,
    TranscriptPasteImport,
)
from app.services import transcript_service
from app.services.meeting_service import MeetingValidationError
from app.services.transcript_service import (
    PayloadTooLargeError,
    UnsupportedFileTypeError,
)

router = APIRouter(prefix="/meetings/import", tags=["transcript-imports"])


@router.post(
    "/text",
    response_model=MeetingDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Import meeting from pasted transcript text",
    description=(
        "Parse pasted transcript text, extract participants, calculate duration, "
        "and persist the meeting and segments transactionally (source='manual')."
    ),
)
def import_meeting_text_endpoint(
    payload: TranscriptPasteImport,
    db: Annotated[Session, Depends(get_db)],
) -> MeetingDetail:
    try:
        meeting = transcript_service.import_meeting_from_text(
            db,
            title=payload.title,
            description=payload.description,
            meeting_date=payload.meeting_date,
            transcript_text=payload.transcript_text,
            source="manual",
        )
    except PayloadTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail=str(exc)
        ) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    return MeetingDetail.model_validate(meeting)


@router.post(
    "/file",
    response_model=MeetingDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Import meeting from uploaded TXT/VTT transcript file",
    description=(
        "Upload a UTF-8 .txt (or .vtt) transcript file up to 2 MB, extract speakers "
        "and timestamps, calculate duration, and persist transactionally (source='uploaded')."
    ),
)
def import_meeting_file_endpoint(
    db: Annotated[Session, Depends(get_db)],
    title: Annotated[str, Form()],
    meeting_date: Annotated[str, Form()],
    file: UploadFile = File(...),
    description: Annotated[str | None, Form()] = None,
) -> MeetingDetail:
    try:
        metadata = TranscriptImportMetadata.model_validate(
            {
                "title": title,
                "description": description,
                "meeting_date": meeting_date,
            }
        )
        meeting = transcript_service.import_meeting_from_file(
            db,
            title=metadata.title,
            description=metadata.description,
            meeting_date=metadata.meeting_date,
            file=file,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=exc.errors(include_url=False, include_input=False),
        ) from exc
    except PayloadTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail=str(exc)
        ) from exc
    except UnsupportedFileTypeError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail=str(exc)
        ) from exc
    except MeetingValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    finally:
        file.file.close()

    return MeetingDetail.model_validate(meeting)

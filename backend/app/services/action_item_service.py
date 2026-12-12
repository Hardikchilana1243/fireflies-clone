"""Service-layer business logic and SQLAlchemy queries for action items."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.base import utc_now
from app.models import ActionItem, Meeting, Participant
from app.schemas.action_item import (
    ActionItemCreate,
    ActionItemStatusFilter,
    ActionItemUpdate,
)
from app.services.meeting_service import (
    MeetingConflictError,
    MeetingNotFoundError,
    MeetingValidationError,
)


def _validate_same_meeting_assignee(
    db: Session, meeting_id: int, assignee_id: int
) -> Participant:
    participant = db.get(Participant, assignee_id)
    if participant is None or participant.meeting_id != meeting_id:
        raise MeetingConflictError(
            f"Participant id={assignee_id} does not belong to meeting {meeting_id}."
        )
    return participant


def list_action_items(
    db: Session,
    meeting_id: int,
    *,
    status_filter: ActionItemStatusFilter = "all",
    assignee_id: int | None = None,
) -> list[ActionItem]:
    """List action items for a meeting ordered deterministically by id."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    stmt = (
        select(ActionItem)
        .options(selectinload(ActionItem.assignee))
        .where(ActionItem.meeting_id == meeting_id)
        .order_by(ActionItem.id.asc())
    )
    if status_filter == "pending":
        stmt = stmt.where(ActionItem.is_completed.is_(False))
    elif status_filter == "completed":
        stmt = stmt.where(ActionItem.is_completed.is_(True))

    if assignee_id is not None:
        stmt = stmt.where(ActionItem.assignee_id == assignee_id)

    return list(db.scalars(stmt).all())


def get_action_item(db: Session, action_item_id: int) -> ActionItem:
    """Fetch a single action item with its optional assignee."""
    stmt = (
        select(ActionItem)
        .options(selectinload(ActionItem.assignee))
        .where(ActionItem.id == action_item_id)
    )
    item = db.scalar(stmt)
    if item is None:
        raise MeetingNotFoundError(f"Action item {action_item_id} not found.")
    return item


def create_action_item(
    db: Session, meeting_id: int, payload: ActionItemCreate
) -> ActionItem:
    """Create a new incomplete action item inside a meeting."""
    if db.get(Meeting, meeting_id) is None:
        raise MeetingNotFoundError(f"Meeting {meeting_id} not found.")

    if payload.assignee_id is not None:
        _validate_same_meeting_assignee(db, meeting_id, payload.assignee_id)

    try:
        item = ActionItem(
            meeting_id=meeting_id,
            assignee_id=payload.assignee_id,
            description=payload.description,
            is_completed=False,
            due_date=payload.due_date,
            completed_at=None,
        )
        db.add(item)
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_action_item(db, item.id)


def update_action_item(
    db: Session, action_item_id: int, payload: ActionItemUpdate
) -> ActionItem:
    """Partially update task description, assignee, due date, or completion state."""
    fields_set = payload.model_fields_set
    if not fields_set:
        raise MeetingValidationError(
            "Provide at least one field to update on the action item."
        )
    for non_null_field in ("description", "is_completed"):
        if non_null_field in fields_set and getattr(payload, non_null_field) is None:
            raise MeetingValidationError(f"{non_null_field} cannot be null.")

    item = db.get(ActionItem, action_item_id)
    if item is None:
        raise MeetingNotFoundError(f"Action item {action_item_id} not found.")

    if "assignee_id" in fields_set and payload.assignee_id is not None:
        _validate_same_meeting_assignee(db, item.meeting_id, payload.assignee_id)

    try:
        if "description" in fields_set and payload.description is not None:
            item.description = payload.description
        if "assignee_id" in fields_set:
            item.assignee_id = payload.assignee_id
        if "due_date" in fields_set:
            item.due_date = payload.due_date

        if "is_completed" in fields_set and payload.is_completed is not None:
            if payload.is_completed:
                if not item.is_completed:
                    item.is_completed = True
                    item.completed_at = utc_now()
            else:
                item.is_completed = False
                item.completed_at = None

        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return get_action_item(db, item.id)


def delete_action_item(db: Session, action_item_id: int) -> None:
    """Delete one action item without affecting the meeting or other records."""
    item = db.get(ActionItem, action_item_id)
    if item is None:
        raise MeetingNotFoundError(f"Action item {action_item_id} not found.")

    try:
        db.delete(item)
        db.commit()
    except Exception:
        db.rollback()
        raise

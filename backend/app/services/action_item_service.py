"""Service-layer business logic and SQLAlchemy queries for action items."""

import math

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.db.base import utc_now
from app.models import ActionItem, Meeting, Participant
from app.schemas.action_item import (
    ActionItemCreate,
    ActionItemFeedItem,
    ActionItemFeedResponse,
    ActionItemStatusFilter,
    ActionItemUpdate,
)
from app.schemas.common import MeetingSource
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


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def list_all_action_items(
    db: Session,
    *,
    status_filter: ActionItemStatusFilter = "all",
    source: MeetingSource | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> ActionItemFeedResponse:
    """List paginated action items across all persisted meetings."""
    base_stmt = (
        select(ActionItem, Meeting.title, Meeting.meeting_date, Meeting.source)
        .join(Meeting, Meeting.id == ActionItem.meeting_id)
        .options(selectinload(ActionItem.assignee))
    )
    count_stmt = select(func.count(ActionItem.id)).join(
        Meeting, Meeting.id == ActionItem.meeting_id
    )

    conditions = []
    if status_filter == "pending":
        conditions.append(ActionItem.is_completed.is_(False))
    elif status_filter == "completed":
        conditions.append(ActionItem.is_completed.is_(True))

    if source is not None:
        conditions.append(Meeting.source == source)

    cleaned_search = search.strip() if search else ""
    if cleaned_search:
        escaped = f"%{_escape_like(cleaned_search)}%"
        conditions.append(
            or_(
                ActionItem.description.ilike(escaped, escape="\\"),
                Meeting.title.ilike(escaped, escape="\\"),
            )
        )

    for cond in conditions:
        base_stmt = base_stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    total = int(db.scalar(count_stmt) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    rows = db.execute(
        base_stmt.order_by(ActionItem.created_at.desc(), ActionItem.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    items: list[ActionItemFeedItem] = []
    for item, meeting_title, meeting_date, meeting_source in rows:
        items.append(
            ActionItemFeedItem(
                id=item.id,
                meeting_id=item.meeting_id,
                assignee_id=item.assignee_id,
                assignee=item.assignee,
                description=item.description,
                is_completed=item.is_completed,
                due_date=item.due_date,
                completed_at=item.completed_at,
                created_at=item.created_at,
                updated_at=item.updated_at,
                meeting_title=meeting_title,
                meeting_date=meeting_date,
                meeting_source=meeting_source,
            )
        )

    return ActionItemFeedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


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

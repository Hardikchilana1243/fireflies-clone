"""SQLAlchemy 2.x declarative base class, UTC DateTime type, and audit mixin.

UTC timestamp convention:
- All datetime columns store UTC timestamps via ``utc_now()`` on Python
  writes and ``CURRENT_TIMESTAMP`` as the SQL server default.
- SQLite does not preserve timezone offsets natively; ``UTCDateTime`` normalizes
  inbound datetimes to UTC and attaches ``timezone.utc`` when reading rows back
  so application code always receives timezone-aware UTC ``datetime`` objects.
"""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import DateTime, Dialect, TypeDecorator, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class UTCDateTime(TypeDecorator[datetime]):
    """Store UTC datetimes in SQLite and always return timezone-aware UTC values."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(
        self, value: datetime | None, dialect: Dialect
    ) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            return value
        return value.astimezone(timezone.utc).replace(tzinfo=None)

    def process_result_value(
        self, value: Any, dialect: Dialect
    ) -> datetime | None:
        if value is None:
            return None
        if isinstance(value, datetime) and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


class Base(DeclarativeBase):
    """Shared declarative base class for all ORM models."""


class TimestampMixin:
    """Reusable created_at and updated_at UTC audit columns."""

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime(),
        default=utc_now,
        server_default=func.current_timestamp(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime(),
        default=utc_now,
        onupdate=utc_now,
        server_default=func.current_timestamp(),
        nullable=False,
    )

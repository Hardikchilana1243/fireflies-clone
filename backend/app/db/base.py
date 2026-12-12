"""SQLAlchemy 2.x declarative base class."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Shared base class for all future ORM models."""

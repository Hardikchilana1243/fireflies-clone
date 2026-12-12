"""Synchronous SQLite engine, connection pragmas, and session dependency.

Transaction ownership:
- Service functions or route handlers explicitly call ``db.commit()`` on writes
  and ``db.rollback()`` when handling domain/persistence errors.
- ``get_db()`` yields a scoped session per request, rolls back on unhandled
  exceptions, and reliably closes the session in ``finally``.
"""

from collections.abc import Generator
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

SQLITE_BUSY_TIMEOUT_SECONDS = 30
SQLITE_BUSY_TIMEOUT_MS = SQLITE_BUSY_TIMEOUT_SECONDS * 1000


def _ensure_sqlite_parent_dir(database_url: str) -> None:
    """Create the parent directory for file-backed SQLite databases if missing."""
    url = make_url(database_url)
    if url.drivername.startswith("sqlite") and url.database and url.database != ":memory:":
        Path(url.database).parent.mkdir(parents=True, exist_ok=True)


def _configure_sqlite_connection(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enforce SQLite foreign keys and busy timeout on every DBAPI connection."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON;")
    cursor.execute(f"PRAGMA busy_timeout = {SQLITE_BUSY_TIMEOUT_MS};")
    cursor.close()


def create_db_engine(database_url: str, *, echo: bool = False) -> Engine:
    """Create a SQLAlchemy Engine configured for SQLite reliability."""
    _ensure_sqlite_parent_dir(database_url)
    db_engine = create_engine(
        database_url,
        echo=echo,
        connect_args={
            "check_same_thread": False,
            "timeout": SQLITE_BUSY_TIMEOUT_SECONDS,
        },
        future=True,
    )
    event.listen(db_engine, "connect", _configure_sqlite_connection)
    return db_engine


def create_session_factory(db_engine: Engine) -> sessionmaker[Session]:
    """Create a synchronous SQLAlchemy sessionmaker bound to the given engine."""
    return sessionmaker(
        bind=db_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )


_initial_settings = get_settings()
engine = create_db_engine(_initial_settings.DATABASE_URL, echo=_initial_settings.DEBUG)
SessionLocal = create_session_factory(engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a synchronous database session."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

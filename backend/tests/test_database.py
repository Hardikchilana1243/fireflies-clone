"""Tests for SQLite engine connectivity, foreign key enforcement, and session lifecycle."""

from pathlib import Path
from unittest.mock import MagicMock

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.db import session as db_session_module
from app.db.session import create_db_engine, create_session_factory, get_db


def test_sqlite_engine_executes_select_one(tmp_path: Path) -> None:
    db_path = tmp_path / "nested" / "connectivity.db"
    test_engine = create_db_engine(f"sqlite:///{db_path}")
    try:
        assert db_path.parent.exists()
        with test_engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar_one()
        assert result == 1
    finally:
        test_engine.dispose()


def test_sqlite_foreign_keys_pragma_enabled(tmp_path: Path) -> None:
    db_path = tmp_path / "fk_pragma.db"
    test_engine = create_db_engine(f"sqlite:///{db_path}")
    try:
        with test_engine.connect() as conn:
            fk_status = conn.execute(text("PRAGMA foreign_keys")).scalar_one()
            busy_timeout = conn.execute(text("PRAGMA busy_timeout")).scalar_one()
        assert fk_status == 1
        assert busy_timeout >= 30000
    finally:
        test_engine.dispose()


def test_sqlite_rejects_invalid_foreign_key_references(tmp_path: Path) -> None:
    db_path = tmp_path / "fk_enforce.db"
    test_engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(test_engine)

    try:
        with test_engine.begin() as conn:
            conn.execute(text("CREATE TABLE temp_parents (id INTEGER PRIMARY KEY)"))
            conn.execute(
                text(
                    "CREATE TABLE temp_children ("
                    "id INTEGER PRIMARY KEY, "
                    "parent_id INTEGER NOT NULL, "
                    "FOREIGN KEY (parent_id) REFERENCES temp_parents(id) ON DELETE CASCADE)"
                )
            )

        with session_factory() as session:
            session.execute(text("INSERT INTO temp_parents (id) VALUES (1)"))
            session.execute(text("INSERT INTO temp_children (id, parent_id) VALUES (10, 1)"))
            session.commit()

            with pytest.raises(IntegrityError):
                session.execute(
                    text("INSERT INTO temp_children (id, parent_id) VALUES (11, 999)")
                )
                session.commit()
            session.rollback()
    finally:
        test_engine.dispose()


def test_get_db_releases_real_session_and_rolls_back_on_error(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    db_path = tmp_path / "session_lifecycle.db"
    test_engine = create_db_engine(f"sqlite:///{db_path}")
    real_factory = create_session_factory(test_engine)

    try:
        # 1. Verify real SQLite session works via get_db() and returns connection to pool
        monkeypatch.setattr(db_session_module, "SessionLocal", real_factory)
        gen_real = get_db()
        db = next(gen_real)
        assert db.execute(text("SELECT 1")).scalar_one() == 1
        assert db.in_transaction()
        with pytest.raises(StopIteration):
            next(gen_real)
        assert not db.in_transaction()

        # 2. Verify explicit rollback & close calls on both normal and error exits
        mock_session = MagicMock()
        monkeypatch.setattr(db_session_module, "SessionLocal", lambda: mock_session)

        gen_ok = get_db()
        assert next(gen_ok) is mock_session
        with pytest.raises(StopIteration):
            next(gen_ok)
        mock_session.rollback.assert_not_called()
        mock_session.close.assert_called_once()

        mock_session.reset_mock()
        gen_err = get_db()
        next(gen_err)
        with pytest.raises(RuntimeError, match="boom"):
            gen_err.throw(RuntimeError("boom"))
        mock_session.rollback.assert_called_once()
        mock_session.close.assert_called_once()
    finally:
        test_engine.dispose()

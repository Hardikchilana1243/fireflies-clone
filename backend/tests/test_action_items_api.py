"""Integration tests for action item listing, CRUD, assignment, due dates, and completion lifecycle."""

from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import ActionItem

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def action_api_env(
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Engine, Path], None, None]:
    db_path = tmp_path / "action_items_api_test.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    engine = create_db_engine(f"sqlite:///{db_path}")
    session_factory = create_session_factory(engine)
    app = create_app(
        settings=Settings(
            _env_file=None,
            DATABASE_URL=f"sqlite:///{db_path}",
            CORS_ORIGINS=["http://localhost:3000"],
            LOG_LEVEL="INFO",
        )
    )

    def _override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as client:
            yield client, session_factory, engine, db_path
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _create_meeting_with_two_participants(
    client: TestClient, title: str
) -> dict:
    resp = client.post(
        "/api/v1/meetings",
        json={
            "title": title,
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_seconds": 300,
            "participants": [
                {"name": "Alex Morgan", "role": "Engineering Lead"},
                {"name": "Sarah Chen", "role": "Product Manager"},
            ],
        },
    )
    assert resp.status_code == 201
    return resp.json()


def test_list_create_and_filter_action_items(
    action_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, db_path = action_api_env
    meeting_a = _create_meeting_with_two_participants(client, "Meeting A")
    meeting_b = _create_meeting_with_two_participants(client, "Meeting B")
    alex_id = meeting_a["participants"][0]["id"]
    sarah_id = meeting_a["participants"][1]["id"]
    other_participant_id = meeting_b["participants"][0]["id"]

    # Nonexistent meeting & empty list
    assert client.get("/api/v1/meetings/999999/action-items").status_code == 404
    r_empty = client.get(f"/api/v1/meetings/{meeting_a['id']}/action-items")
    assert r_empty.status_code == 200
    assert r_empty.json() == []

    # Create assigned task with past/future due date
    r1 = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        json={
            "description": "  Review the updated dashboard design  ",
            "assignee_id": sarah_id,
            "due_date": "2026-12-18",
        },
    )
    assert r1.status_code == 201
    task1 = r1.json()
    assert task1["description"] == "Review the updated dashboard design"
    assert task1["assignee_id"] == sarah_id
    assert task1["assignee"]["name"] == "Sarah Chen"
    assert task1["due_date"] == "2026-12-18"
    assert task1["is_completed"] is False
    assert task1["completed_at"] is None

    # Create unassigned task without due date
    r2 = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        json={"description": "Schedule retrospective"},
    )
    assert r2.status_code == 201
    task2 = r2.json()
    assert task2["assignee_id"] is None
    assert task2["assignee"] is None
    assert task2["due_date"] is None

    # Overdue due date is allowed
    r3 = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        json={
            "description": "Historical overdue item",
            "assignee_id": alex_id,
            "due_date": "2026-12-01",
        },
    )
    assert r3.status_code == 201

    # Validation & cross-meeting assignee rejection
    assert (
        client.post(
            f"/api/v1/meetings/{meeting_a['id']}/action-items",
            json={"description": "   "},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/meetings/{meeting_a['id']}/action-items",
            json={"description": "Valid", "is_completed": True},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/meetings/{meeting_a['id']}/action-items",
            json={"description": "Cross assignee", "assignee_id": other_participant_id},
        ).status_code
        == 409
    )

    # Complete task1 so status filters can be verified
    assert (
        client.patch(
            f"/api/v1/action-items/{task1['id']}", json={"is_completed": True}
        ).status_code
        == 200
    )

    assert len(client.get(f"/api/v1/meetings/{meeting_a['id']}/action-items").json()) == 3
    pending = client.get(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        params={"status": "pending"},
    ).json()
    assert len(pending) == 2
    completed = client.get(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        params={"status": "completed"},
    ).json()
    assert [c["id"] for c in completed] == [task1["id"]]
    by_alex = client.get(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        params={"assignee_id": alex_id},
    ).json()
    assert len(by_alex) == 1
    assert (
        client.get(
            f"/api/v1/meetings/{meeting_a['id']}/action-items",
            params={"status": "invalid"},
        ).status_code
        == 422
    )

    # Verify persistence across independent reopened SQLite engine
    reopened = create_db_engine(f"sqlite:///{db_path}")
    reopened_factory = create_session_factory(reopened)
    try:
        with reopened_factory() as session:
            persisted = session.scalars(
                select(ActionItem).where(ActionItem.meeting_id == meeting_a["id"])
            ).all()
            assert len(persisted) == 3
    finally:
        reopened.dispose()


def test_get_patch_completion_reopening_assignment_and_deletion_lifecycle(
    action_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = action_api_env
    meeting_a = _create_meeting_with_two_participants(client, "Lifecycle Meeting")
    meeting_b = _create_meeting_with_two_participants(client, "Other Meeting")
    alex_id = meeting_a["participants"][0]["id"]
    sarah_id = meeting_a["participants"][1]["id"]
    other_pid = meeting_b["participants"][0]["id"]

    created = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        json={"description": "Initial task", "due_date": "2026-12-20"},
    ).json()
    task_id = created["id"]
    created_at = created["created_at"]

    # Get individual item & 404
    assert client.get(f"/api/v1/action-items/{task_id}").status_code == 200
    assert client.get("/api/v1/action-items/999999").status_code == 404

    # Assign -> reassign -> unassign, update description & clear due date
    r_assign = client.patch(
        f"/api/v1/action-items/{task_id}", json={"assignee_id": alex_id}
    )
    assert r_assign.status_code == 200
    assert r_assign.json()["assignee"]["name"] == "Alex Morgan"

    r_reassign = client.patch(
        f"/api/v1/action-items/{task_id}",
        json={"assignee_id": sarah_id, "description": "Updated task wording"},
    )
    assert r_reassign.status_code == 200
    assert r_reassign.json()["assignee"]["name"] == "Sarah Chen"
    assert r_reassign.json()["description"] == "Updated task wording"
    assert r_reassign.json()["due_date"] == "2026-12-20"
    assert r_reassign.json()["id"] == task_id
    assert r_reassign.json()["created_at"] == created_at

    # Complete task -> sets completed_at automatically
    r_done = client.patch(
        f"/api/v1/action-items/{task_id}", json={"is_completed": True}
    )
    assert r_done.status_code == 200
    first_completed_at = r_done.json()["completed_at"]
    assert r_done.json()["is_completed"] is True
    assert first_completed_at is not None

    # Repeated is_completed=True preserves original completed_at
    r_done_again = client.patch(
        f"/api/v1/action-items/{task_id}", json={"is_completed": True}
    )
    assert r_done_again.status_code == 200
    assert r_done_again.json()["completed_at"] == first_completed_at

    # Editing description/due_date/assignee of completed task keeps completion state
    r_edit_done = client.patch(
        f"/api/v1/action-items/{task_id}",
        json={"description": "Completed task edited", "due_date": None, "assignee_id": None},
    )
    assert r_edit_done.status_code == 200
    assert r_edit_done.json()["is_completed"] is True
    assert r_edit_done.json()["completed_at"] == first_completed_at
    assert r_edit_done.json()["due_date"] is None
    assert r_edit_done.json()["assignee_id"] is None

    # Reopen task -> clears completed_at
    r_reopen = client.patch(
        f"/api/v1/action-items/{task_id}", json={"is_completed": False}
    )
    assert r_reopen.status_code == 200
    assert r_reopen.json()["is_completed"] is False
    assert r_reopen.json()["completed_at"] is None

    # Repeated reopen keeps completed_at=None
    r_reopen_again = client.patch(
        f"/api/v1/action-items/{task_id}", json={"is_completed": False}
    )
    assert r_reopen_again.status_code == 200
    assert r_reopen_again.json()["completed_at"] is None

    # Invalid PATCHes leave state unchanged
    for bad_patch in (
        {},
        {"description": None},
        {"description": "   "},
        {"is_completed": None},
        {"completed_at": datetime.now(timezone.utc).isoformat()},
        {"meeting_id": meeting_b["id"]},
    ):
        assert client.patch(f"/api/v1/action-items/{task_id}", json=bad_patch).status_code == 422

    assert (
        client.patch(
            f"/api/v1/action-items/{task_id}", json={"assignee_id": other_pid}
        ).status_code
        == 409
    )
    still_intact = client.get(f"/api/v1/action-items/{task_id}").json()
    assert still_intact["description"] == "Completed task edited"

    # Task shows up in MeetingDetail
    detail = client.get(f"/api/v1/meetings/{meeting_a['id']}").json()
    assert [t["id"] for t in detail["action_items"]] == [task_id]

    # Delete task preserves meeting & participants; deleting missing task -> 404
    assert client.delete(f"/api/v1/action-items/{task_id}").status_code == 204
    assert client.delete(f"/api/v1/action-items/{task_id}").status_code == 404
    after_del = client.get(f"/api/v1/meetings/{meeting_a['id']}").json()
    assert after_del["action_items"] == []
    assert len(after_del["participants"]) == 2


def test_action_items_with_regeneration_participant_removal_and_meeting_cascade(
    action_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, session_factory, _, _ = action_api_env

    imported = client.post(
        "/api/v1/meetings/import/text",
        json={
            "title": "Action Item Integration Meeting",
            "meeting_date": "2026-12-14T10:00:00Z",
            "transcript_text": (
                "[00:00] Alex: We agreed to ship the task API.\n"
                "[00:05] Sarah: I will finalize the QA checklist.\n"
            ),
        },
    ).json()
    m_id = imported["id"]

    # Add a third participant who has no transcript lines, assign a manual task to them
    with_reviewer = client.patch(
        f"/api/v1/meetings/{m_id}",
        json={
            "participants": [
                {"id": p["id"], "name": p["name"]} for p in imported["participants"]
            ]
            + [{"name": "Reviewer Only"}]
        },
    ).json()
    reviewer = next(p for p in with_reviewer["participants"] if p["name"] == "Reviewer Only")

    manual_task = client.post(
        f"/api/v1/meetings/{m_id}/action-items",
        json={"description": "Manual reviewer task", "assignee_id": reviewer["id"]},
    ).json()
    client.patch(f"/api/v1/action-items/{manual_task['id']}", json={"is_completed": True})

    # Regenerate intelligence -> preserves completed manual task
    regen = client.post(
        f"/api/v1/meetings/{m_id}/intelligence/regenerate",
        json={"confirm_overwrite": True},
    )
    assert regen.status_code == 200
    regen_manual = next(
        t for t in regen.json()["action_items"] if t["id"] == manual_task["id"]
    )
    assert regen_manual["is_completed"] is True
    assert regen_manual["completed_at"] is not None

    # Removing action-item-only participant unassigns their task safely
    without_reviewer = client.patch(
        f"/api/v1/meetings/{m_id}",
        json={
            "participants": [
                {"id": p["id"], "name": p["name"]}
                for p in with_reviewer["participants"]
                if p["id"] != reviewer["id"]
            ]
        },
    )
    assert without_reviewer.status_code == 200
    unassigned_manual = next(
        t
        for t in without_reviewer.json()["action_items"]
        if t["id"] == manual_task["id"]
    )
    assert unassigned_manual["assignee_id"] is None

    # Deleting meeting cascades to all its action items
    assert client.delete(f"/api/v1/meetings/{m_id}").status_code == 204
    with session_factory() as session:
        assert (
            session.scalars(
                select(ActionItem).where(ActionItem.meeting_id == m_id)
            ).all()
            == []
        )


def test_cross_meeting_action_items_feed_pagination_and_filters(
    action_api_env: tuple[TestClient, sessionmaker[Session], Engine, Path],
) -> None:
    client, _, _, _ = action_api_env
    meeting_a = _create_meeting_with_two_participants(client, "Alpha Sync")
    meeting_b = _create_meeting_with_two_participants(client, "Beta Planning")

    t1 = client.post(
        f"/api/v1/meetings/{meeting_a['id']}/action-items",
        json={"description": "Prepare release checklist", "due_date": "2026-12-20"},
    ).json()
    t2 = client.post(
        f"/api/v1/meetings/{meeting_b['id']}/action-items",
        json={"description": "Finalize budget spreadsheet"},
    ).json()
    t3 = client.post(
        f"/api/v1/meetings/{meeting_b['id']}/action-items",
        json={"description": "Send architecture notes"},
    ).json()
    assert client.patch(
        f"/api/v1/action-items/{t2['id']}", json={"is_completed": True}
    ).status_code == 200

    # All tasks feed returns items across both meetings enriched with meeting metadata
    feed_all = client.get("/api/v1/action-items?page=1&page_size=2").json()
    assert feed_all["total"] == 3
    assert feed_all["total_pages"] == 2
    assert len(feed_all["items"]) == 2
    assert feed_all["items"][0]["id"] == t3["id"]
    assert feed_all["items"][0]["meeting_title"] == "Beta Planning"
    assert feed_all["items"][0]["meeting_source"] == "manual"

    feed_p2 = client.get("/api/v1/action-items?page=2&page_size=2").json()
    assert len(feed_p2["items"]) == 1
    assert feed_p2["items"][0]["id"] == t1["id"]
    assert feed_p2["items"][0]["meeting_title"] == "Alpha Sync"

    # Status, source, and literal search filters
    completed = client.get("/api/v1/action-items?status=completed").json()
    assert completed["total"] == 1
    assert completed["items"][0]["id"] == t2["id"]

    by_search = client.get("/api/v1/action-items?search=Alpha").json()
    assert by_search["total"] == 1
    assert by_search["items"][0]["meeting_id"] == meeting_a["id"]

    none_uploaded = client.get("/api/v1/action-items?source=uploaded").json()
    assert none_uploaded["total"] == 0

"""End-to-end backend lifecycle test against a migrated, seeded SQLite database."""

from collections.abc import Generator
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app
from app.models import (
    ActionItem,
    KeyTopic,
    Meeting,
    MeetingChapter,
    MeetingSummary,
    Participant,
    TranscriptSegment,
)
from app.seeds.seed import run_seed

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _build_app_for_db(db_path: Path):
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
    return app, engine, session_factory


def test_complete_end_to_end_meeting_lifecycle_persistence_and_seed_integrity(
    tmp_path: Path,
) -> None:
    db_path = tmp_path / "e2e_lifecycle.db"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(cfg, "head")

    app1, engine1, factory1 = _build_app_for_db(db_path)
    with factory1() as seed_session:
        assert run_seed(seed_session).applied is True

    with TestClient(app1) as client:
        # 1-7. Import realistic pasted transcript and verify extracted artifacts
        import_resp = client.post(
            "/api/v1/meetings/import/text",
            json={
                "title": "E2E Release Readiness Sync",
                "description": "Initial release readiness check.",
                "meeting_date": "2026-12-12T14:00:00Z",
                "transcript_text": (
                    "[00:00] Alex Morgan: We agreed to keep SQLite as the single database for production.\n"
                    "[00:08] Sarah Chen: I will finalize the deployment checklist tomorrow.\n"
                    "[00:18] Alex Morgan: Good, I will run the migration verification today."
                ),
            },
        )
        assert import_resp.status_code == 201
        created = import_resp.json()
        meeting_id = created["id"]
        assert created["source"] == "manual"
        assert [p["name"] for p in created["participants"]] == ["Alex Morgan", "Sarah Chen"]
        assert created["duration_seconds"] >= 19
        assert created["transcript_segments"][0]["start_ms"] == 0
        assert created["summary"] is not None
        assert created["summary"]["source"] == "heuristic"
        assert len(created["action_items"]) >= 2
        assert len(created["chapters"]) >= 1
        assert len(created["key_topics"]) >= 1

        alex_id = created["participants"][0]["id"]
        sarah_id = created["participants"][1]["id"]
        first_seg_id = created["transcript_segments"][0]["id"]

        # 8-11. Library retrieval, title search, participant filter, and date filter
        lib_resp = client.get("/api/v1/meetings")
        assert lib_resp.status_code == 200
        assert lib_resp.json()["total"] == 9  # 8 seeded + 1 imported

        search_resp = client.get("/api/v1/meetings", params={"search": "Release Readiness"})
        assert search_resp.status_code == 200
        assert [m["id"] for m in search_resp.json()["items"]] == [meeting_id]

        part_resp = client.get("/api/v1/meetings", params={"participant": "sarah chen"})
        assert part_resp.status_code == 200
        assert any(m["id"] == meeting_id for m in part_resp.json()["items"])

        date_resp = client.get(
            "/api/v1/meetings",
            params={"date_from": "2026-12-12", "date_to": "2026-12-12"},
        )
        assert date_resp.status_code == 200
        assert [m["id"] for m in date_resp.json()["items"]] == [meeting_id]

        # 12. Edit meeting metadata
        patch_m = client.patch(
            f"/api/v1/meetings/{meeting_id}",
            json={"title": "E2E Release Readiness Finalized", "duration_seconds": 60},
        )
        assert patch_m.status_code == 200
        assert patch_m.json()["title"] == "E2E Release Readiness Finalized"

        # 13. Edit transcript segment
        patch_seg = client.patch(
            f"/api/v1/meetings/{meeting_id}/transcript/{first_seg_id}",
            json={
                "text": "We agreed to keep SQLite with persistent volume storage for production.",
                "end_ms": 9000,
            },
        )
        assert patch_seg.status_code == 200
        assert patch_seg.json()["end_ms"] == 9000

        # 14. Manually edit meeting summary
        patch_sum = client.patch(
            f"/api/v1/meetings/{meeting_id}/summary",
            json={"overview": "Manually refined executive overview."},
        )
        assert patch_sum.status_code == 200
        assert patch_sum.json()["source"] == "manual"

        # 15-17. Create, assign, and complete a new action item
        create_task = client.post(
            f"/api/v1/meetings/{meeting_id}/action-items",
            json={"description": "Verify hosted health endpoint", "due_date": "2026-12-20"},
        )
        assert create_task.status_code == 201
        task_id = create_task.json()["id"]
        assert create_task.json()["assignee_id"] is None

        assign_task = client.patch(
            f"/api/v1/action-items/{task_id}",
            json={"assignee_id": alex_id},
        )
        assert assign_task.status_code == 200
        assert assign_task.json()["assignee"]["id"] == alex_id

        complete_task = client.patch(
            f"/api/v1/action-items/{task_id}",
            json={"is_completed": True},
        )
        assert complete_task.status_code == 200
        completed_at = complete_task.json()["completed_at"]
        assert completed_at is not None

        # Also check reassignment to Sarah works then keep on Alex
        assert (
            client.patch(
                f"/api/v1/action-items/{task_id}",
                json={"assignee_id": sarah_id},
            ).status_code
            == 200
        )

        # 18-19. Regenerate intelligence with confirmation; completed & manual tasks persist
        regen = client.post(
            f"/api/v1/meetings/{meeting_id}/intelligence/regenerate",
            json={"confirm_overwrite": True, "include_new_action_items": False},
        )
        assert regen.status_code == 200
        regen_data = regen.json()
        assert regen_data["summary"]["source"] == "heuristic"
        assert "persistent volume storage" in regen_data["summary"]["notes"]
        matching_tasks = [t for t in regen_data["action_items"] if t["id"] == task_id]
        assert len(matching_tasks) == 1
        assert matching_tasks[0]["is_completed"] is True
        assert matching_tasks[0]["completed_at"] == completed_at
        assert matching_tasks[0]["assignee_id"] == sarah_id

    # 20. Dispose first engine cleanly
    app1.dependency_overrides.clear()
    engine1.dispose()

    # 21-22. Reopen same SQLite file with a fresh engine and verify all persisted edits
    app2, engine2, factory2 = _build_app_for_db(db_path)
    try:
        with TestClient(app2) as client2:
            persisted_resp = client2.get(f"/api/v1/meetings/{meeting_id}")
            assert persisted_resp.status_code == 200
            persisted = persisted_resp.json()
            assert persisted["title"] == "E2E Release Readiness Finalized"
            assert persisted["duration_seconds"] == 60
            assert persisted["transcript_segments"][0]["end_ms"] == 9000
            assert persisted["summary"]["source"] == "heuristic"
            persisted_task = next(t for t in persisted["action_items"] if t["id"] == task_id)
            assert persisted_task["is_completed"] is True
            assert persisted_task["completed_at"] == completed_at
            assert persisted_task["assignee_id"] == sarah_id

            # 23. Delete the imported meeting
            del_resp = client2.delete(f"/api/v1/meetings/{meeting_id}")
            assert del_resp.status_code == 204
            assert client2.get(f"/api/v1/meetings/{meeting_id}").status_code == 404

            # 24-25. Verify owned entities are removed and 8 seeded meetings remain untouched
            with factory2() as session:
                for model in (
                    Participant,
                    TranscriptSegment,
                    MeetingSummary,
                    ActionItem,
                    MeetingChapter,
                    KeyTopic,
                ):
                    remaining = session.scalar(
                        select(func.count()).select_from(model).where(model.meeting_id == meeting_id)
                    )
                    assert remaining == 0
                total_meetings = session.scalar(select(func.count()).select_from(Meeting))
                assert total_meetings == 8

            # 26. Delete one seeded meeting, re-run seed_all(), and confirm it is NOT restored
            seeded_id = client2.get("/api/v1/meetings").json()["items"][0]["id"]
            assert client2.delete(f"/api/v1/meetings/{seeded_id}").status_code == 204

        with factory2() as reseed_session:
            assert run_seed(reseed_session).applied is False
        with TestClient(app2) as client3:
            after_reseed = client3.get("/api/v1/meetings").json()
            assert after_reseed["total"] == 7
            assert all(m["id"] != seeded_id for m in after_reseed["items"])
    finally:
        app2.dependency_overrides.clear()
        engine2.dispose()

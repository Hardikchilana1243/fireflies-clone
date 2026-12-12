# System Architecture — Fireflies.ai Clone

This document outlines the full-stack architecture for the Fireflies.ai Clone. Phase 1 established the baseline skeletons, Phase 2 implemented centralized backend configuration, CORS policy, logging/error handling, and the SQLite database foundation, Phase 3 implemented the seven-table SQLAlchemy 2.x relational schema, Phase 4 added Alembic migrations, database initialization, and idempotent offline seed data, Phase 5 implemented meeting CRUD REST endpoints and library querying, Phase 6 implemented transcript/timestamp parsing, pasted/uploaded import, and transcript segment CRUD, Phase 7 implemented deterministic meeting intelligence generation, summary/topic/chapter management APIs, and safe regeneration, Phase 8 implemented complete independent action item CRUD, assignment, due date, and completion lifecycle APIs, and Phase 9 completed the full backend audit, ASGI request-body size protection, E2E lifecycle/persistence tests, fresh-install verification, and frontend integration/deployment readiness documentation. Fireflies UI modules will be implemented next starting in Phase 10.

---

## 1. High-Level Overview

```text
+-----------------------------------+        HTTP / JSON         +-----------------------------------+
|         Frontend (Next.js)        | <------------------------> |         Backend (FastAPI)         |
|  App Router, TypeScript, Tailwind |      /api/v1/* routes      |  Python, SQLAlchemy 2.x, Pydantic |
+-----------------------------------+                            +-----------------------------------+
                                                                                   |
                                                                                   v
                                                                 +-----------------------------------+
                                                                 |          SQLite Database          |
                                                                 |   PRAGMA foreign_keys=ON + volume |
                                                                 +-----------------------------------+
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework:** Next.js App Router with `src/` directory and `@/*` path alias.
- **Language & Styling:** TypeScript (strict checking) and Tailwind CSS.
- **API Configuration:** Centralized in `src/lib/constants.ts` via `API_BASE_URL`, reading `NEXT_PUBLIC_API_BASE_URL` with a local fallback (`http://localhost:8000/api/v1`). React components do not hardcode backend URLs.
- **Planned Feature-Based Directory Structure:**
  - `src/app/` — Route segments, root layout, and global styles.
  - `src/features/` — Domain-focused feature modules (e.g., `meetings/`, `transcript/`, `summary/`, `player/`) introduced incrementally as features are built.
  - `src/components/` — Shared UI primitives and layout shells.
  - `src/lib/` — API client utilities, formatting helpers, and shared constants.
  - `src/types/` — Shared TypeScript interfaces matching backend Pydantic schemas.

---

## 3. Backend Architecture (`backend/`)

- **Framework:** FastAPI served by Uvicorn.
- **Implemented Package Structure:**
  - `app/main.py` — Application factory (`create_app(settings=None)`), CORS middleware, global exception handler, and versioned router mounting.
  - `app/core/config.py` — Typed `Settings` via `pydantic-settings`, resolving `backend/.env` and relative SQLite paths relative to `BACKEND_DIR`, with `get_settings()` (`@lru_cache`) and `clear_settings_cache()` for tests.
  - `app/core/middleware.py` — `RequestBodyLimitMiddleware` enforcing `MAX_REQUEST_BODY_BYTES` (3 MB default) across `Content-Length` headers and streamed ASGI bodies before multipart/JSON buffering (Phase 9).
  - `app/core/logging.py` — Configures root and `app` loggers using `LOG_LEVEL`.
  - `app/db/base.py` — SQLAlchemy 2.x `DeclarativeBase` (`Base`), `UTCDateTime` type decorator, and `TimestampMixin`.
  - `app/db/session.py` — `create_db_engine()`, `create_session_factory()`, module-level `engine`/`SessionLocal`, and FastAPI `get_db()` dependency.
  - `app/models/` — SQLAlchemy 2.x ORM models (`Meeting`, `Participant`, `TranscriptSegment`, `MeetingSummary`, `ActionItem`, `MeetingChapter`, `KeyTopic`) registered via `app/models/__init__.py` (Phase 3; see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)).
  - `alembic/` & `alembic.ini` — Alembic schema migrations reading `DATABASE_URL` dynamically from `get_settings()`, with SQLite `render_as_batch=True` and `PRAGMA foreign_keys=ON` (Phase 4).
  - `app/seeds/` — Offline deterministic seed fixtures (`data/`), fixture validator, `seed_history` metadata table, and idempotent CLI `python -m app.seeds` (Phase 4).
  - `app/parsers/` — Framework-independent `timestamp_parser.py` and `transcript_parser.py` supporting TXT formats A–D, optional WebVTT, speaker extraction, and duration estimation (Phase 6).
  - `app/intelligence/` — Framework-independent deterministic meeting intelligence package (`summarizer.py`, `action_extractor.py`, `topic_extractor.py`, `chapter_generator.py`, `generator.py`) (Phase 7; see [MEETING_INTELLIGENCE.md](MEETING_INTELLIGENCE.md)).
  - `app/schemas/` — Pydantic 2.x request/response schemas for meetings, participants, transcripts, summaries, action items, topics, chapters, and regeneration (Phases 5–8).
  - `app/services/` — Service-layer business logic (`meeting_service.py`, `transcript_service.py`, `intelligence_service.py`, `action_item_service.py`) keeping routes thin and transactions atomic (Phases 5–8).
  - `app/api/v1/router.py` — Centralized `api_router` registering `health.py`, `imports.py` (before dynamic routes), `meetings.py`, `transcripts.py`, `summaries.py`, `topics.py`, `chapters.py`, `intelligence.py`, and `action_items.py` (Phases 5–8).
  - `tests/` — Pytest suite covering config, CORS, health/OpenAPI, unhandled errors, SQLite connectivity, foreign keys, session cleanup, ORM models, Alembic migrations, seed idempotency, Meetings APIs, transcript parsing/import/CRUD, deterministic intelligence/summary/topic/chapter APIs, action item lifecycle APIs, E2E persistence lifecycle, participant removal policy, and ASGI body limits.
- **Planned Frontend Additions (Upcoming Phases):**
  - Fireflies visual reference research (Phase 10A) followed by Next.js Fireflies workspace UI modules (Phases 10–22) and hosted deployment verification (Phase 23).

---

## 4. Configuration, CORS Policy & Error Handling

### 4.1 Environment Configuration
- Loaded from OS environment variables and `backend/.env` (resolved explicitly against the `backend/` directory so behavior is independent of the shell's working directory).
- Supports `APP_NAME`, `APP_VERSION`, `APP_ENV`, `DEBUG`, `API_V1_PREFIX`, `DATABASE_URL`, `CORS_ORIGINS`, `LOG_LEVEL`, and `MAX_REQUEST_BODY_BYTES`.
- Relative `DATABASE_URL` SQLite paths (e.g., `sqlite:///./data/fireflies.db`) resolve deterministically relative to `backend/`.

### 4.2 CORS & Request Body Limits
- Configured via `CORSMiddleware` (outermost) and `RequestBodyLimitMiddleware` (inner) inside `create_app()` using `settings.CORS_ORIGINS` and `settings.MAX_REQUEST_BODY_BYTES` (default 3 MB).
- Placing `CORSMiddleware` outermost ensures even early `413 Content Too Large` rejections return `Access-Control-Allow-Origin` headers for allowed origins while blocking disallowed origins.
- Defaults to `["http://localhost:3000", "http://127.0.0.1:3000"]` and supports production origins via environment configuration.
- Unrestricted wildcard origins (`"*"`) are explicitly rejected by `Settings` validation.
- Allows `GET`, `POST`, `PATCH`, `DELETE`, and `OPTIONS` methods and standard JSON/API request headers (`Accept`, `Authorization`, `Content-Type`, `Origin`, `X-Requested-With`).
- `allow_credentials` is set to `False` (no cookie/credentialed auth is required by the assignment).

### 4.3 Logging & Exception Handling
- Logging verbosity is controlled by `LOG_LEVEL`.
- FastAPI's built-in `HTTPException` and `RequestValidationError` responses are preserved.
- Unexpected unhandled exceptions are logged via `logger.exception(...)` and return a generic `500` JSON response (`{"detail": "Internal server error"}`) without exposing stack traces or internal details.

---

## 5. SQLite Engine, Foreign Keys & Transaction Strategy

### 5.1 Engine & Connection Pragmas
- Synchronous SQLAlchemy 2.x engine with `check_same_thread=False` and `timeout=30` for SQLite concurrency compatibility under FastAPI.
- Parent directories for file-backed SQLite databases are automatically created if absent.
- Every DBAPI connection executes:
  - `PRAGMA foreign_keys = ON;` — Enforces referential integrity (SQLite disables foreign keys by default).
  - `PRAGMA busy_timeout = 30000;` — Reduces transient lock errors during concurrent reads/writes.
- `Base.metadata.create_all()` is **not** called on startup; schema lifecycle will be managed via Alembic migrations starting in Phase 4.

### 5.2 Transaction Ownership & Session Lifecycle
- `get_db()` yields a synchronous `Session` per request.
- Service functions or route handlers explicitly own transactions (`db.commit()` on successful writes; `db.rollback()` on handled persistence/domain errors).
- On unhandled exceptions, `get_db()` calls `db.rollback()`, and its `finally` block always executes `db.close()` so database connections are reliably released.

### 5.3 Persistent Production Storage & Migration Workflow
- Because SQLite stores data in a single file, production deployments must configure `DATABASE_URL` to an absolute path on a persistent mounted volume (e.g., `sqlite:////var/data/fireflies/fireflies.db`).
- Run `python -m alembic upgrade head` from `backend/` as an explicit initialization/release step before starting Uvicorn; `Base.metadata.create_all()` is never called at application startup.
- Seed data (`python -m app.seeds`) is an explicit, idempotent offline CLI command tracked via the technical `seed_history` table so user edits and deletions persist across restarts and redeployments.

---

## 6. SQLite Data Model (Implemented in Phase 3, Migrated in Phase 4)

All seven normalized entities are implemented in `backend/app/models/` and migrated via Alembic (`backend/alembic/versions/aa882b492147_create_core_meeting_intelligence_schema.py`). See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for full details, including the technical `seed_history` metadata table.

- **`meetings`**: Primary meeting record (`id`, `title`, `description`, `meeting_date`, `duration_seconds`, `media_url`, `media_type`, `source`, `created_at`, `updated_at`).
- **`participants`**: Meeting-specific speakers/attendees (`id`, `meeting_id`, `name`, `email`, `role`, `avatar_color`, `created_at`, `updated_at`) with composite parent key `(meeting_id, id)`.
- **`transcript_segments`**: Ordered utterances (`id`, `meeting_id`, `participant_id`, `start_ms`, `end_ms`, `text`, `created_at`, `updated_at`) with composite same-meeting speaker FK.
- **`meeting_summaries`**: One-to-one summary & notes (`id`, `meeting_id`, `overview`, `notes`, `source`, `created_at`, `updated_at`).
- **`action_items`**: Follow-up tasks (`id`, `meeting_id`, `assignee_id`, `description`, `is_completed`, `due_date`, `completed_at`, `created_at`, `updated_at`) with composite same-meeting assignee FK and completion consistency check.
- **`meeting_chapters`**: Chronological sections (`id`, `meeting_id`, `title`, `description`, `start_ms`, `end_ms`, `created_at`, `updated_at`).
- **`key_topics`**: Ordered discussion topics (`id`, `meeting_id`, `name`, `description`, `position`, `created_at`, `updated_at`) unique per `(meeting_id, name)`.

---

## 7. REST API Surface (`/api/v1`)

See [API.md](API.md) for full request/response payloads, validation rules, and error codes.

| Endpoint Area | Responsibility |
| --- | --- |
| `GET /api/v1/health` | Service health check returning `{"status": "ok"}` (implemented in Phase 1, routed via `api_router` in Phase 2). |
| `GET /api/v1/meetings` | Paginated Meetings Library with title search, participant filter (`EXISTS`), UTC calendar date range, and `newest`/`oldest` sort (Phase 5). |
| `GET /api/v1/meetings/{id}` | Complete nested meeting detail (participants, ordered transcript segments with speakers, summary, action items, chapters, key topics) (Phase 5). |
| `POST /api/v1/meetings` | Atomic creation of manual meeting metadata and participants (`201 Created`) (Phase 5). |
| `PATCH /api/v1/meetings/{id}` | Partial update of metadata and declarative participant sync (`200 OK`, `409 Conflict` for speaker/temporal conflicts) (Phase 5). |
| `DELETE /api/v1/meetings/{id}` | Cascade-delete meeting and owned content while preserving `seed_history` (`204 No Content`) (Phase 5). |
| `POST /api/v1/meetings/import/text` | Atomic pasted transcript ingestion with speaker extraction and duration calculation (`source="manual"`) (Phase 6). |
| `POST /api/v1/meetings/import/file` | Bounded UTF-8 `.txt`/`.vtt` upload ingestion (`source="uploaded"`, `413`/`415`/`422` validation) (Phase 6). |
| `GET /api/v1/meetings/{id}/transcript` | Chronological segment retrieval with optional literal substring search (Phase 6). |
| `POST/PATCH/DELETE /api/v1/meetings/{id}/transcript` | Transcript segment creation, editing, and deletion with duration/speaker checks (Phase 6). |
| `GET/PATCH /api/v1/meetings/{id}/summary` | Retrieve or manually edit/create meeting summary (`source="manual"`) (Phase 7). |
| `GET/POST/PATCH/DELETE /api/v1/meetings/{id}/topics` | Key topic listing and CRUD with per-meeting uniqueness (Phase 7). |
| `GET/POST/PATCH/DELETE /api/v1/meetings/{id}/chapters` | Chronological chapter listing and CRUD within duration bounds (Phase 7). |
| `POST /api/v1/meetings/{id}/intelligence/regenerate` | Explicit confirmed regeneration of summary, topics, and chapters preserving action items (Phase 7). |
| `GET/POST /api/v1/meetings/{id}/action-items` | List meeting action items (`status`, `assignee_id` filters) or create a task (Phase 8). |
| `GET/PATCH/DELETE /api/v1/action-items/{id}` | Retrieve, edit, assign, complete/reopen (`completed_at` lifecycle), or delete a task (Phase 8). |

Interactive OpenAPI/Swagger documentation is served automatically at `/docs`.

---

## 8. Planned Media Playback & Transcript Synchronization Architecture

To ensure smooth, deterministic synchronization across both real media files and media-free meetings:

1. **Canonical Time Representation:**
   - All persisted timestamps (`start_ms`, `end_ms`, `duration_ms`) are stored and exchanged over REST APIs as **integer milliseconds**.
   - At the browser boundary, milliseconds are converted to seconds (`ms / 1000`) when reading or setting `HTMLMediaElement.currentTime` and `HTMLMediaElement.duration`.
2. **Dual-Mode Playback Engine & Media Placeholder Strategy:**
   - **Simulated Playback Fallback (Default for Seeded Meetings):** Seeded meetings leave `media_url` and `media_type` `NULL` rather than attaching fabricated or external URLs. A deterministic `requestAnimationFrame` / interval-based timer advances virtual playback time from `0` to `duration_ms`, supporting play, pause, playback rate, and seeking identically to native media.
   - **Native HTML5 Media Mode:** When a meeting has an associated audio or video source (e.g., `Engineering Weekly Standup`, designated as the candidate to adapt into an original short recording in Phase 15), an `<audio>` or `<video>` element drives playback and emits `timeupdate`, `seeked`, `play`, and `pause` events.
3. **Shared Playback State & Bidirectional Sync:**
   - A shared meeting-player state coordinates the media controller, seek bar, chapter markers, and transcript list:
     - **Transcript → Media:** Clicking any transcript segment or chapter timestamp sets the player position to `segment.start_ms` (converted to seconds for HTML5 media).
     - **Media → Transcript:** As `currentTimeMs` updates, the active segment (`start_ms <= currentTimeMs < end_ms`) is highlighted and smoothly scrolled into view when auto-scroll is enabled.

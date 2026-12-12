# System Architecture — Fireflies.ai Clone

This document outlines the planned full-stack architecture for the Fireflies.ai Clone. Phase 1 establishes the baseline frontend and backend skeletons; database models, REST endpoints, and interactive UI modules will be added in subsequent phases.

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
                                                                 |   Managed via Alembic migrations  |
                                                                 +-----------------------------------+
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework:** Next.js App Router with `src/` directory and `@/*` path alias.
- **Language & Styling:** TypeScript (strict checking) and Tailwind CSS.
- **Planned Feature-Based Directory Structure:**
  - `src/app/` — Route segments, root layout, and global styles.
  - `src/features/` — Domain-focused feature modules (e.g., `meetings/`, `transcript/`, `summary/`, `player/`) introduced incrementally as features are built.
  - `src/components/` — Shared UI primitives and layout shells.
  - `src/lib/` — API client utilities, formatting helpers (e.g., millisecond-to-timestamp formatters), and shared constants.
  - `src/types/` — Shared TypeScript interfaces matching backend Pydantic schemas.

---

## 3. Backend Architecture (`backend/`)

- **Framework:** FastAPI served by Uvicorn.
- **Planned Package Structure:**
  - `app/main.py` — Application factory (`create_app`), CORS configuration, and router registration.
  - `app/api/v1/` — Versioned REST endpoints (`health.py` in Phase 1; meetings, transcripts, summaries, and action items in later phases).
  - `app/core/` — Configuration and database session management (planned).
  - `app/models/` — SQLAlchemy 2.x ORM models (planned).
  - `app/schemas/` — Pydantic request/response models (planned).
  - `app/services/` — Business logic, transcript parsing, and summary generation/seeding (planned).
  - `alembic/` — Schema migrations (planned).
  - `tests/` — Pytest integration and unit tests (planned).

---

## 4. Planned SQLite Data Model

All entities will be stored in a local SQLite database managed via SQLAlchemy 2.x and Alembic:

- **`meetings`**: Primary meeting record (`id`, `title`, `date`/`started_at`, `duration_ms`, `media_url`, `overview`, `created_at`, `updated_at`).
- **`participants`**: Speakers/attendees associated with a meeting (`id`, `meeting_id`, `name`, `role`/`email`, `color_token`).
- **`transcript_segments`**: Ordered utterances (`id`, `meeting_id`, `speaker_name`, `start_ms`, `end_ms`, `text`, `sequence_index`).
- **`chapters`**: Timestamped topic sections (`id`, `meeting_id`, `title`, `summary`, `start_ms`).
- **`key_topics`**: Extracted topic tags/phrases linked to a meeting.
- **`action_items`**: Trackable tasks (`id`, `meeting_id`, `description`, `assignee`, `due_date`, `is_completed`, `source_timestamp_ms`).

---

## 5. Planned REST API Surface (`/api/v1`)

| Endpoint Area | Planned Responsibility |
| --- | --- |
| `GET /api/v1/health` | Service health check returning `{"status": "ok"}` (implemented in Phase 1). |
| `/api/v1/meetings` | List (with search, participant/date filters, recency sort), create (pasted/uploaded transcript), get detail, update metadata/participants, delete. |
| `/api/v1/meetings/{id}/transcript` | Retrieve and search transcript segments. |
| `/api/v1/meetings/{id}/action-items` | Create, update, toggle completion, and delete action items. |

Interactive OpenAPI/Swagger documentation is served automatically at `/docs`.

---

## 6. Planned Media Playback & Transcript Synchronization Architecture

To ensure smooth, deterministic synchronization across both real media files and media-free meetings:

1. **Canonical Time Representation:**
   - All persisted timestamps (`start_ms`, `end_ms`, `duration_ms`) are stored and exchanged over REST APIs as **integer milliseconds**.
   - At the browser boundary, milliseconds are converted to seconds (`ms / 1000`) when reading or setting `HTMLMediaElement.currentTime` and `HTMLMediaElement.duration`.
2. **Dual-Mode Playback Engine:**
   - **Native HTML5 Media Mode:** When a meeting has an associated audio or video source (e.g., an original sample recording), an `<audio>` or `<video>` element drives playback and emits `timeupdate`, `seeked`, `play`, and `pause` events.
   - **Simulated Playback Fallback:** When a meeting has no media file, a deterministic `requestAnimationFrame` / interval-based timer advances virtual playback time from `0` to `duration_ms`, supporting play, pause, playback rate, and seeking identically to native media.
3. **Shared Playback State & Bidirectional Sync:**
   - A shared meeting-player state coordinates the media controller, seek bar, chapter markers, and transcript list:
     - **Transcript → Media:** Clicking any transcript segment or chapter timestamp sets the player position to `segment.start_ms` (converted to seconds for HTML5 media).
     - **Media → Transcript:** As `currentTimeMs` updates, the active segment (`start_ms <= currentTimeMs < end_ms`) is highlighted and smoothly scrolled into view when auto-scroll is enabled.

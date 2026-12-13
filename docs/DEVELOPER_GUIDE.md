# Developer Understanding & Interview Guide

A concise architectural reference explaining how every major workflow in the Fireflies.ai Clone operates, with direct source paths for technical walkthroughs.

---

## 1. End-to-End Request Flow

1. **Browser -> Next.js UI**: Route entry points live in `frontend/src/app/` (`page.tsx` landing, `login/page.tsx`, `signup/page.tsx`, `(workspace)/*`, and `meetings/[meetingId]/page.tsx`). Global providers (`ThemeProvider`, `QueryProvider`, `TooltipProvider`, `AppToaster`) wrap the tree in `frontend/src/app/layout.tsx`.
2. **Typed Transport**: Feature hooks (`frontend/src/features/meetings/hooks/`, `frontend/src/features/tasks/hooks/`) call typed functions in `frontend/src/lib/api/` (`client.ts`, `meetings.ts`, `intelligence.ts`), reading `API_BASE_URL` cleanly from `frontend/src/lib/constants.ts`.
3. **Middleware & CORS**: Requests enter FastAPI (`backend/app/main.py`) wrapped outermost by `CORSMiddleware` (rejecting wildcard `*` in `backend/app/core/config.py`) and inner `RequestBodyLimitMiddleware` (`backend/app/core/middleware.py`, enforcing a `3 MB` ASGI limit across both `Content-Length` and chunked bodies).
4. **Thin Routers -> Service Transactions -> SQLite**: Routers under `backend/app/api/v1/` validate inputs via Pydantic (`backend/app/schemas/` with `extra="forbid"`) and delegate to `backend/app/services/`. Services own explicit `db.commit()` / `db.rollback()`, backed by SQLite with `PRAGMA foreign_keys=ON` and `PRAGMA busy_timeout=30000` (`backend/app/db/session.py`).

---

## 2. Database Design & Integrity

Defined across 7 normalized ORM models in `backend/app/models/`:

- **`meetings`**: Root entity (`title`, `meeting_date` UTC, `duration_seconds`, optional `media_url` / `media_type`, `source`: `seeded` | `manual` | `uploaded`).
- **`participants`**: Meeting-scoped speakers/attendees (`id`, `meeting_id` FK). Deleting a participant in `PATCH /meetings/{id}` checks active `transcript_segments` references cleanly; deleting a meeting cascades across child tables (`ON DELETE CASCADE`).
- **`transcript_segments`**: Chronological utterances using **integer milliseconds** (`start_ms`, `end_ms`) to prevent floating-point drift. Uses a **composite foreign key** `(meeting_id, participant_id) -> participants(meeting_id, id)` so a speaker can never belong to a different meeting.
- **`meeting_summaries`**: Optional `1:1` (`unique=True` FK) storing `overview`, `notes`, and `source` (`seeded` | `heuristic` | `manual`).
- **`action_items`**: Follow-up tasks with composite nullable assignee FK `(meeting_id, assignee_id) -> participants(meeting_id, id)` (`SET NULL` safety) and synchronized `completed_at` timestamps.
- **`meeting_chapters` & `key_topics`**: Ordered (`start_ms` / `position`) intelligence artifacts with per-meeting topic uniqueness (`uq_key_topics_meeting_name`).

---

## 3. Meeting CRUD, Transcript Parsing & Heuristic Intelligence

- **Parsing (`backend/app/parsers/`)**: `transcript_parser.py` & `timestamp_parser.py` parse WebVTT cues and plain-text Formats A–D (`[00:12] Speaker: ...`, `Speaker (00:12): ...`, etc.), handle UTF-8 BOM/multiline utterances, normalize speakers cleanly, and compute total duration if omitted. Upload limits reject files `> 2 MB`, `> 200,000` chars, or `> 2,000` segments.
- **Deterministic Intelligence (`backend/app/intelligence/`)**: On text/VTT import (`POST /meetings/import/text` or `/file`), `generator.py` runs purely deterministic, offline heuristics:
  - `summarizer.py`: Extractive sentence scoring for `overview` + structured bullet `notes`.
  - `action_extractor.py`: Rule-based action commitment & deadline phrase matching.
  - `topic_extractor.py`: Scored term extraction for concise key topics.
  - `chapter_generator.py`: Lexical-shift & interval boundary detection for timestamped chapters.
- **Safe Regeneration (`intelligence_service.py`)**: `POST /meetings/{id}/intelligence/regenerate` requires explicit `confirm_overwrite: true`, replaces summary/topics/chapters cleanly inside a transaction, and preserves existing `action_items` IDs, assignees, completion states, and due dates.

---

## 4. Playback Sync, Search & Export

- **Single Playback Clock (`frontend/src/features/notepad/hooks/use-meeting-playback.ts`)**: Maintains `currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate` (`1x–2x`), `playbackMode` (`native` | `simulated`), and error fallback in one controller. Simulated playback uses `performance.now()` + `requestAnimationFrame` (preventing timer drift); native `<audio>`/`<video>` syncs `loadedmetadata` duration & `timeupdate`/`seeked`/`error` events cleanly and tears down timers on meeting switches.
- **Active Segment Mapping (`transcript-sync.ts`)**: `findActiveTranscriptSegmentId` uses half-open intervals (`start_ms <= t < end_ms`) with deterministic tie-breaking; manual scroll pauses auto-follow in `TranscriptPanel` (`transcript-panel.tsx`) without interfering with playback.
- **Search & Safe Highlighting (`transcript-search.ts`, `highlighted-text.tsx`)**: Normalizes outer whitespace cleanly and performs case-insensitive literal substring matching (safe against regex special characters and multi-character Unicode case-folding offsets via UTF-16 `indexMap`), rendering React `<mark>` nodes without `dangerouslySetInnerHTML`.
- **Global Search & Exports**: `GlobalSearchOverlay` (`global-search-overlay.tsx`) calls `GET /api/v1/meetings/search` (escaped SQL LIKE wildcards, deduplicated meetings) and links snippets to `/meetings/{id}?t={start_ms}&q={keyword}`. `DownloadExportPopover` (`export-meeting.ts`) serializes live `MeetingDetail` state into sanitized `.txt` or `.md` downloads via `Blob` URLs.

---

## 5. TanStack Query Cache Synchronization & Persistence

- Query keys live in `frontend/src/lib/api/meetings.ts` (`meetingQueryKeys`) and `frontend/src/lib/api/intelligence.ts` (`actionItemQueryKeys`).
- Mutations in `frontend/src/features/meetings/hooks/use-meeting-mutations.ts` and `frontend/src/features/tasks/hooks/use-action-items.ts` invalidate affected list, detail (`meetingId`), action-item feed, participants directory, and topics directory caches atomically on success so edits made in Notepad immediately reflect in `/meetings`, `/tasks`, and Details drawers.
- Migrations run explicitly via `alembic upgrade head` before startup (`render_as_batch=True`), and `python -m app.seeds` tracks `seed_history` so restarts/redeploys never overwrite user edits or delete user meetings.

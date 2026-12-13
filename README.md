# Fireflies.ai Clone — Meeting Notes & Transcription Platform

> **Disclaimer:** This is an **unofficial educational clone** of Fireflies.ai built for the Arcfront SDE Fullstack hiring assignment. It is not affiliated with, endorsed by, or connected to Fireflies.ai Corp.

A full-stack post-meeting workspace implemented with **Next.js (App Router + TypeScript + Tailwind CSS)**, **Python FastAPI**, **SQLAlchemy 2.x**, **Alembic**, and **SQLite** with relational persistence across seven core tables.

---

## Live Deployment & Repository Links

- **Live Frontend Application (Vercel Hobby):** https://fireflies-clone-rust.vercel.app/
- **Live Backend Service (Render Free):** https://fireflies-clone-qw7w.onrender.com
- **Live API v1 Base & OpenAPI Docs:** https://fireflies-clone-qw7w.onrender.com/api/v1 · https://fireflies-clone-qw7w.onrender.com/docs
- **GitHub Repository:** https://github.com/Hardikchilana1243/fireflies-clone

> **Hosted Storage Limitation (Render Free):** The live backend runs on Render Free using **ephemeral local SQLite storage**. All CRUD operations, edits, action items, and transcript imports persist across ordinary requests and browser refreshes during an active instance, and startup migrations/seeding (`alembic upgrade head && python -m app.seeds`) automatically restore the 8 seeded meetings. However, user-created changes are **not guaranteed to survive Render Free service spin-downs, restarts, or redeployments** without attaching a mounted persistent disk. First requests after idle spin-down may also incur a brief cold-start delay.

---

## Implemented Features

- **Landing Page & Demo Onboarding (`/`, `/login`, `/signup`)**: Fireflies-inspired marketing landing page with dismissible banner, 4-column MegaMenu navigation, animated hero headline & vector mascot, interactive 4-tab product showcase, FAQ accordion, and frictionless demo onboarding (`Alex Morgan`) requiring zero passwords or registration.
- **Meetings Library (`/meetings`, `/meetings?scope=uploads`)**: Four-region Fireflies dark/light shell displaying date-grouped persisted meetings with titles, UTC timestamps, durations, participant avatars, debounced title search, URL-synchronized `Newest first` / `Oldest first` sorting, `Participants` directory lookup, searchable `# Topics` filter, inclusive UTC `Date Range` presets + custom range, `Captured From` source filter, details drawer, and pagination.
- **Global Transcript & Title Search (`Ctrl + K`)**: Centered overlay executing literal case-insensitive searches across both `meetings.title` and `transcript_segments.text`, highlighting matched `<mark>` spans and deep-linking transcript hits directly to `/meetings/{id}?t={ms}&q={keyword}`.
- **Interactive Meeting Notepad (`/meetings/[meetingId]`)**:
  - **Bidirectional Playback Sync**: Authoritative `useMeetingPlayback` controller synchronizing `1x–2x` playback speeds, `±15s` skips, `1ms`-step seek bar, clickable timestamps/utterances, clickable chapters, and smooth container auto-scrolling (`Follow playback`). Supports simulated playback (`"Simulated playback — no recording attached"`) when `media_url` is `null` plus native HTML5 `<audio>`/`<video>` playback.
  - **Within-Meeting Transcript Search**: Literal phrase highlighting (`<mark>`), turn/hit counters, `Prev`/`Next`/`Enter`/`Shift+Enter` navigation, click-to-play, and close-to-resume.
  - **Summary, Topics, Chapters & Editing**: Structured Overview, Markdown-safe Notes, Key Topics, Timestamped Chapters, persistent inline summary editing (`source="manual"`), confirmed local heuristic regeneration (`POST /intelligence/regenerate`), and inline transcript segment add/edit/delete.
  - **TXT & Markdown Export**: Download complete Transcript (optional speaker labels & timestamps) and Summary (title, UTC date, Overview, Notes, Key Topics, Chapters, Action Items) in `.txt` or `.md` directly beside the media player (`PDF` export is deferred).
- **Meeting CRUD & Transcript Import**: Upload UTF-8 `.txt` / `.vtt` files (up to `2 MB`), paste formatted transcripts, create manual meetings, edit metadata/participants (protecting transcript speakers), and cascade-delete meetings.
- **Action Items & Task Manager (`/tasks`)**: Create, assign (within parent meeting), set/clear due dates, edit, complete, reopen, group (`Created date`, `Due date`, `Status`, `Meeting`), and delete action items synced across Notepad and Tasks.
- **Themes & Workspace Views (`/settings`, `/home`, placeholders)**: Persistent `Dark` (default), `Light`, and `System` theme controls plus honest UI placeholders for unsupported external capabilities (`Ask Fred` chat, `Voice Agents`, live recording bots, OAuth providers, and CRM/calendar connectors).

---

## Technology Stack

- **Frontend (`frontend/`)**: Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS v4, TanStack Query, Radix UI primitives, Lucide React icons, Sonner toasts, local `@fontsource-variable/inter`, Playwright E2E tests.
- **Backend (`backend/`)**: Python 3.12, FastAPI, Uvicorn, Pydantic v2 & `pydantic-settings`, SQLAlchemy 2.x, Alembic, SQLite (`PRAGMA foreign_keys=ON`), Pytest & HTTPX.

---

## Repository Structure

```text
fireflies-clone/
├── backend/
│   ├── alembic/             # Schema migrations (initial revision aa882b492147)
│   ├── app/
│   │   ├── api/v1/          # Versioned REST routers (health, imports, meetings, transcripts, intelligence, action items)
│   │   ├── core/            # Typed Pydantic Settings, ASGI body-limit middleware, logging
│   │   ├── db/              # DeclarativeBase, UTCDateTime, SQLite engine & get_db()
│   │   ├── intelligence/    # Deterministic extractive summary, task, topic & chapter pipeline
│   │   ├── models/          # 7 SQLAlchemy ORM models
│   │   ├── parsers/         # TXT (Formats A–D) & WebVTT transcript/timestamp parsers
│   │   ├── schemas/         # Request & response validation schemas
│   │   ├── seeds/           # Idempotent CLI seeder (8 realistic meetings, 42 action items)
│   │   ├── services/        # Atomic transactional SQLAlchemy services
│   │   └── main.py          # FastAPI factory (CORS, middleware, exception handlers, router)
│   ├── tests/               # Backend Pytest integration & unit test suite
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
├── docs/                    # Architecture, Schema, API, Contract, Deployment & Developer Guide
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router pages (/, /login, /signup, (workspace)/*, /meetings/[meetingId])
│   │   ├── components/      # Shared UI primitives, Providers & Workspace shell
│   │   ├── features/        # Feature modules (landing, auth, meetings, notepad, tasks, settings)
│   │   ├── lib/             # Typed fetch client, TanStack Query keys, demo-session pref
│   │   └── styles/          # Tokens, typography, base, motion CSS
│   ├── tests/e2e/           # Playwright browser verification suites
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Architecture & Database Summary

- **Architecture**: Next.js Client/App components communicate over typed HTTP/JSON (`NEXT_PUBLIC_API_BASE_URL`) via TanStack Query hooks to a stateless FastAPI REST service (`PRAGMA foreign_keys=ON`), which persists state transactionally into SQLite. See [System Architecture](docs/ARCHITECTURE.md) and [Developer Guide](docs/DEVELOPER_GUIDE.md).
- **Database Schema (7 Core Tables)**: `meetings`, `participants`, `transcript_segments` (composite FK `(meeting_id, participant_id)`), `meeting_summaries` (`1:1`), `action_items` (composite nullable FK `(meeting_id, assignee_id)`), `meeting_chapters`, and `key_topics`, plus `seed_history` and `alembic_version`. See [Database Schema](docs/DATABASE_SCHEMA.md).

---

## API Overview

Base path: `/api/v1` (OpenAPI Swagger UI at `/docs`):

- `GET /api/v1/health` — Backend readiness probe.
- `GET /api/v1/meetings`, `POST /api/v1/meetings`, `GET/PATCH/DELETE /api/v1/meetings/{id}` — Library listing (`search`, `participant`, `topic`, `source`, `date_from`, `date_to`, `sort`, pagination) and meeting CRUD.
- `GET /api/v1/meetings/participants`, `GET /api/v1/meetings/topics`, `GET /api/v1/meetings/search` — Normalized directories & deduplicated global title/transcript search.
- `POST /api/v1/meetings/import/text`, `POST /api/v1/meetings/import/file` — Atomic pasted & `.txt`/`.vtt` upload ingestion (`2 MB` cap) with heuristic intelligence extraction.
- `GET/POST/PATCH/DELETE /api/v1/meetings/{id}/transcript` — Ordered segment listing & CRUD.
- `GET/PATCH /api/v1/meetings/{id}/summary`, `POST /api/v1/meetings/{id}/intelligence/regenerate`, and `/topics`, `/chapters` endpoints.
- `GET /api/v1/action-items`, `GET/POST /api/v1/meetings/{id}/action-items`, `GET/PATCH/DELETE /api/v1/action-items/{id}`.

Full request/response examples live in [API Reference](docs/API.md) and [Frontend API Contract](docs/FRONTEND_API_CONTRACT.md).

---

## Environment Setup & Local Development

### Prerequisites

- Node.js v22+ and `npm`
- Python 3.12+

### Environment Files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 1. Backend Startup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m alembic upgrade head
python -m app.seeds
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Startup

```bash
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:3000` (landing page) or jump straight into the demo workspace at `http://127.0.0.1:3000/meetings`.

---

## Verification & Testing Commands

```bash
# Backend checks & tests
cd backend
.venv/bin/python -m pip check
.venv/bin/python -m alembic check
.venv/bin/python -m pytest -q

# Frontend checks & build
cd frontend
npm run lint
npm run typecheck
npm run build

# End-to-end Playwright suite (with backend & frontend running)
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e
```

---

## Assumptions, Limitations & Production Readiness

- **Mocked Demo Authentication**: Authentication is intentionally mocked as permitted by the assignment (`Alex Morgan` demo identity). There are no real login gates or multi-tenant permissions, and external Google/Microsoft OAuth options are disabled placeholders.
- **Shared Public Workspace**: When hosted publicly, visitors share one SQLite database; UI notices warn users not to upload confidential recordings or personal data.
- **Simulated Media & Heuristic AI**: Seeded records without attached audio run a simulated `requestAnimationFrame` timeline (`"Simulated playback — no recording attached"`). Initial summaries, topics, chapters, and action items use deterministic local rules rather than an external LLM.
- **Hosting Model & Live Ephemeral SQLite Limitation**: The live demonstration deployment runs on **Vercel Hobby** (frontend) and **Render Free** (backend). On Render Free, SQLite resides on ephemeral container storage: mutations persist across ordinary requests and page refreshes while the container is awake, and startup runs `alembic upgrade head && python -m app.seeds`, but newly created/edited records do **not** survive service restarts, idle spin-downs, or redeployments. For durable production persistence, deploy FastAPI as a single worker backed by a mounted persistent volume (`DATABASE_URL=sqlite:////var/data/fireflies/fireflies.db`; see [Deployment Guide](docs/DEPLOYMENT.md)).

---

## Documentation Index

- [Developer Interview & Code Guide](docs/DEVELOPER_GUIDE.md)
- [Requirements](docs/REQUIREMENTS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Reference](docs/API.md)
- [Frontend API Contract](docs/FRONTEND_API_CONTRACT.md)
- [Meeting Intelligence Pipeline](docs/MEETING_INTELLIGENCE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Acceptance Matrix](docs/ACCEPTANCE_MATRIX.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [UI Reference](docs/UI_REFERENCE.md)

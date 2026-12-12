# Project Requirements — Fireflies.ai Clone

This document records the product and engineering requirements for the **Fireflies.ai Clone — Meeting Notes & Transcription Platform**, an unofficial full-stack engineering assignment built incrementally across 25 phases (Phase 0 through Phase 24).

---

## 1. Mandatory Functional Requirements

### 1.1 Meetings Library
- Display meeting title, date, duration, and participants.
- Search meetings by title.
- Filter meetings by date and participant.
- Sort meetings by recency.
- Include navigation, profile, and settings placeholders matching the Fireflies workspace structure.

### 1.2 Meeting Detail Workspace
- Interactive timestamped transcript with speaker labels.
- Media player with seek bar and playback controls.
- Bidirectional transcript-media synchronization:
  - Clicking a transcript segment seeks the media to that segment's timestamp.
  - Playing or seeking the media updates the active transcript segment and scrolls it into view.
- Transcript search with highlighted matches.

### 1.3 AI Summary and Notes
- Meeting overview.
- Action items.
- Key topics.
- Timestamped chapters.
- Seeded, mocked, or generated summaries.

### 1.4 Meeting Management & Persistence
- Create meetings using pasted or uploaded transcripts.
- Edit meeting metadata and participants.
- Delete meetings.
- Add, edit, and complete action items.
- Persist meetings, transcripts, summaries, and tasks in **SQLite**.

### 1.5 Fireflies.ai User Experience
- Closely reproduce Fireflies navigation, meeting library, meeting detail, transcript panels, summary panels, forms, modals, filters, and notifications.
- Avoid substituting a generic SaaS dashboard layout.
- Ground visual styling and layout decisions in official Fireflies UI references during the designated design phase.

---

## 2. Allowed Placeholders

The following capabilities are explicitly outside the scope of live implementation and should be represented as clean UI/functional placeholders where appropriate:
- Live meeting bot joining calls.
- Real-time or batch speech-to-text (ASR) processing.
- Zoom, Google Meet, and external calendar integrations.
- Multi-user team collaboration.
- Production authentication and identity management.

---

## 3. Optional Features (Post-Mandatory Only)

Implement the following optional enhancements **only after** all mandatory requirements are complete and verified:
- Global transcript search across all meetings.
- Markdown and TXT export.
- Tags for categorizing meetings.
- Transcript highlights and comments.
- Dark mode.
- Meeting-based AI chat.

---

## 4. Technical & Architectural Constraints

- **Frontend Stack:** Next.js (App Router), TypeScript (`strict` mode), Tailwind CSS, ESLint, `npm`. Future UI dependencies may include Lucide React, TanStack Query, Sonner, and shadcn/ui primitives as needed in later phases.
- **Backend Stack:** Python, FastAPI, SQLAlchemy 2.x, Pydantic, SQLite, Alembic, Pytest.
- **Database Rule:** Use SQLite exclusively; do not introduce PostgreSQL, MongoDB, or other database engines.
- **API Boundary:** All backend persistence and business logic must live in the FastAPI service rather than Next.js API routes.
- **Timestamp Convention:** Persist all transcript and chapter timestamps as **integer milliseconds** in the database and API, converting to seconds in the browser when interacting with HTML5 media APIs.
- **Current Phase Boundary Note:** As of Phase 9, the complete FastAPI + SQLite backend is implemented, audited, and verified (meeting CRUD, pasted/uploaded transcript import with ASGI request-body protection, transcript segment CRUD, deterministic meeting intelligence generation, summary/topic/chapter APIs, safe regeneration, complete action-item lifecycle APIs, E2E persistence tests, fresh-install verification, frontend integration contract, deployment guide, and acceptance matrix). Official Fireflies visual research (Phase 10A), Next.js Fireflies UI, media playback sync, and hosted deployment verification (Phase 23) remain pending.

---

## 5. Assignment Deliverables & Evaluation Requirements

The assignment requires preserving and delivering all of the following:
- **Public GitHub repository** containing both `frontend/` and `backend/` with clean commit history.
- **Hosted working application** backed by persistent SQLite storage.
- **Complete documentation** covering README setup, system architecture, relational database schema, and REST API contracts.
- **Original implementation** written specifically for this assignment without copying existing clone repositories.
- **Interview readiness** — clean, modular, readable code that the developer can explain in detail during technical evaluation.

---

## 6. Frontend Visual & Interaction Acceptance Criteria (Pending UI Phases)

> **Status:** All Fireflies UI implementation, visual design research, and interaction verification remain **pending** for upcoming frontend phases.

When the frontend workspace is built in later phases, it must satisfy:
- **Reference-matched visual layout:** Navigation shell, Meetings Library, and Meeting Detail panels modeled closely after official Fireflies UI references (not a generic SaaS template).
- **Typography and spacing:** Consistent hierarchy, readable line lengths, and balanced panel padding/gaps across desktop and responsive breakpoints.
- **Interactive states:** Clear hover, focus-visible, and pressed states on buttons, rows, transcript segments, and filter controls.
- **Dropdown and modal transitions:** Smooth, accessible open/close behavior for filters, menus, create/edit modals, and delete confirmation dialogs.
- **Sidebar behavior:** Faithful left navigation rail, active route state, and profile/settings placeholders.
- **Toast animations:** Non-intrusive notifications for create, update, delete, and error feedback.
- **Transcript scrolling:** Automatic scroll tracking during playback with clean pause/resume behavior when manually scrolling.
- **Playback controls:** Seek bar, play/pause, skip forward/back, speed selector, and simulated playback indicator when media is absent.
- **Loading and empty states:** Dedicated skeletons/spinners and distinct empty states for "no meetings" vs. "no filter matches".
- **Visual & interaction verification:** Side-by-side screenshot comparison against official Fireflies references and automated/manual reference-based interaction testing.

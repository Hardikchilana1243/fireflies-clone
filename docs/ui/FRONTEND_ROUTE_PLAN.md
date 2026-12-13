# Frontend App Router Plan — Fireflies.ai Clone

Defines the Next.js App Router structure (`frontend/src/app/`) balancing the Fireflies workspace navigation against the immediate evaluator requirement: opening `/` must load the live database-backed **Meetings Library** immediately without login gates or onboarding barriers.

---

## 1. Route Map & Feature Classification

| Route | Title / Purpose | Category | Backend Endpoints Used | Notes |
| --- | --- | --- | --- | --- |
| **`/`** | **Meetings Library (Default Landing Workspace)** | **Mandatory Functional** | Redirect -> `/meetings` | Implemented in Phase 11 (`redirect("/meetings")`) so evaluators land straight in the Meetings workspace without clicking past a login gate. |
| **`/meetings`** | **Meetings Library (Contextual Workspace)** | **Mandatory Functional** | `GET /api/v1/meetings` (Phase 12) | Phase 11 shell + contextual `All Meetings` / `Uploads` / `Manual Notes` drawer active; database rows connect in Phase 12. |
| **`/meetings/[meetingId]`** | **Meeting Detail / Fireflies Notepad** | **Mandatory Functional** | `GET /meetings/{id}` (Phase 14) | Standalone shell route mounted outside `(workspace)/`; full Notepad UI & player connect in Phases 14–17. |
| **`/tasks`** | **Action Items Overview** | **Mandatory Functional Enhancement** | Phase 17 pending | Phase 11 workspace shell + honest Phase 17 placeholder active. |
| **`/settings`** | **Workspace & Account Settings Placeholder** | **Permitted Placeholder** | None required | Phase 11 `Personal \| AI Settings \| Workspace` placeholder tabs active (`Settings & profile placeholders`). |
| `/askfred`, `/ai-skills`, `/analytics`, `/voice-agents`, `/integrations` | Sidebar Placeholder Routes | **Permitted Placeholder** | None | Phase 11 clean Fireflies-styled honest placeholder pages active (zero fake chats/charts/connectors). |

---

## 2. Navigation Guardrails

1. **Zero Login Wall:** Assumes a default logged-in workspace user (`Fireflies Workspace`); never show a sign-in gate blocking `/`.
2. **Every Mandatory Feature Functional:** Meeting library, search/filters/sorting, meeting creation (upload/paste/form), metadata/participant editing, deletion, interactive transcript, bidirectional playback sync, transcript search, summary/notes/topics/chapters, and action item CRUD must all persist to FastAPI + SQLite.
3. **Optional Bonus Features Deferred:** Global cross-meeting transcript search modal, Markdown/TXT download export, meeting tags, transcript comments/highlights, dark mode, and meeting AI chat will only be added **after** every mandatory requirement is verified complete.

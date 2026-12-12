# Frontend App Router Plan — Fireflies.ai Clone

Defines the Next.js App Router structure (`frontend/src/app/`) balancing the Fireflies workspace navigation against the immediate evaluator requirement: opening `/` must load the live database-backed **Meetings Library** immediately without login gates or onboarding barriers.

---

## 1. Route Map & Feature Classification

| Route | Title / Purpose | Category | Backend Endpoints Used | Notes |
| --- | --- | --- | --- | --- |
| **`/`** | **Meetings Library (Default Landing Workspace)** | **Mandatory Functional** | `GET /api/v1/meetings`, `POST /api/v1/meetings*`, `PATCH /api/v1/meetings/{id}`, `DELETE /api/v1/meetings/{id}` | Renders the Fireflies Meetings Library directly so evaluators land straight in the meeting list without clicking past a welcome gate. |
| **`/meetings`** | **Meetings Library (Alias / Direct Sidebar Target)** | **Mandatory Functional** | Same as `/` | Canonical sidebar `Meetings` link or shares the exact `MeetingsLibraryView` component (or redirects cleanly to `/` / renders identically so both `/` and `/meetings` work seamlessly). |
| **`/meetings/[meetingId]`** | **Meeting Detail / Fireflies Notepad** | **Mandatory Functional** | `GET /meetings/{id}`, `/transcript*`, `/summary`, `/topics*`, `/chapters*`, `/intelligence/regenerate`, `/action-items*` | Full split-pane Notepad workspace (Summary + Notes + Topics + Chapters + Action Items on left; searchable interactive Transcript on right; docked bottom Media Player bar). |
| **`/tasks`** | **Action Items Overview (Cross-Meeting View or Selector)** | **Mandatory Functional Enhancement** | `GET /api/v1/meetings` + `GET /api/v1/meetings/{id}/action-items`, `PATCH /api/v1/action-items/{id}` | Matches the Fireflies sidebar `Tasks` entry; displays tasks grouped by meeting with completion toggles and deep-links to `/meetings/[meetingId]`. |
| **`/settings`** | **Workspace & Account Settings Placeholder** | **Permitted Placeholder** | None required (reads/displays config/health indicator optionally) | Reproduces Fireflies' `Personal`, `AI Settings`, and `Workspace` tabs cleanly as documented placeholders (`Settings & profile placeholders` requirement). |
| `/integrations`, `/analytics`, `/voice-agents`, `/askfred` | Sidebar Placeholder Routes or Drawer Info | **Permitted Placeholder** | None | Clean Fireflies-styled placeholder states explaining simulated scope (live bot / external CRM / AskFred AI chat), clearly marked as placeholders rather than broken 404s. |

---

## 2. Navigation Guardrails

1. **Zero Login Wall:** Assumes a default logged-in workspace user (`Fireflies Workspace`); never show a sign-in gate blocking `/`.
2. **Every Mandatory Feature Functional:** Meeting library, search/filters/sorting, meeting creation (upload/paste/form), metadata/participant editing, deletion, interactive transcript, bidirectional playback sync, transcript search, summary/notes/topics/chapters, and action item CRUD must all persist to FastAPI + SQLite.
3. **Optional Bonus Features Deferred:** Global cross-meeting transcript search modal, Markdown/TXT download export, meeting tags, transcript comments/highlights, dark mode, and meeting AI chat will only be added **after** every mandatory requirement is verified complete.

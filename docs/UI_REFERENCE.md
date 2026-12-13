# UI Reference — Fireflies.ai Clone

> **Status:** **Phases 10A–12B visual foundations, shell, Meetings Library & authenticated theme parity completed** (2026 official + authenticated Fireflies visual research, Dark/Light/System theme system, local `Inter Variable` motion system, four-region workspace shell, Ask Fred panel, Global Search overlay, Notifications, Capture menu, Filters popover, and SQLite-backed Meetings Library). Phase 13 search & filter integration and Phase 14 Meeting Notepad follow next.

---

## 1. Official Reference URLs Inspected

- **Interactive Product Demo:** <https://fireflies.ai/demo> (embeds Navattic tour `https://capture.navattic.com/cmlhwbijc001704lbbxn63v2q`)
- **Meetings Library (Notebook Guide):** <https://guide.fireflies.ai/articles/4827382971-learn-about-fireflies-notebook> (2026 UI baseline; 29 screenshots/GIFs)
- **Meeting Notepad Guide:** <https://guide.fireflies.ai/articles/6653885315-learn-about-the-fireflies-notepad> (2026 UI baseline)
- **AI Meeting Summaries Guide:** <https://guide.fireflies.ai/articles/9547055509-fireflies-ai-meeting-summaries> (2026 UI baseline; 26 screenshots/GIFs)
- **Transcript Search Guide:** <https://guide.fireflies.ai/articles/2014980251-how-to-search-within-meeting-transcripts> (early 2025 supplement for search counter & playback highlight)
- **Product Walkthrough Guide:** <https://guide.fireflies.ai/articles/1162264254-complete-product-demo-walkthrough> (2026 walkthrough video embed)
- **Uploads Feature Guide:** <https://guide.fireflies.ai/articles/3893959957-learn-about-the-uploads-feature-in-fireflies> (2026 dropzone & upload queue reference)

---

## 2. Phase 10A Specification Documents (`docs/ui/`)

1. [Fireflies Reference Catalog](ui/FIREFLIES_REFERENCE_CATALOG.md) — Reference IDs (`FF-LIB-01` through `FF-SETTINGS-01`), version policy, asset audit, and access limitations.
2. [Screen & Visual Specifications](ui/SCREEN_SPECIFICATIONS.md) — Typography (`Inter`), pixel-sampled hex palette (`#6938EF`, `#623AE6`, `#5925DC`, `#F4F3FF`, `#FCFCFD`, `#FFFFFF`, `#334054`, `#C11574`, `#FFFAEA`, `#B73026`), layout proportions, modals, and playback behavior.
3. [Interaction & Transition Reference](ui/INTERACTION_REFERENCE.md) — 16 workspace transitions, hover/focus states, keyboard controls, and provisional Phase 10C timing guardrails.
4. [Component Inventory & API Mapping](ui/COMPONENT_INVENTORY.md) — Component architecture and REST endpoint / TanStack Query integration mapping.
5. [Frontend Route Plan](ui/FRONTEND_ROUTE_PLAN.md) — Next.js App Router structure (`/`, `/meetings`, `/meetings/[meetingId]`, `/tasks`, `/settings`) and placeholder boundaries.
6. [Design System Specification (Phase 10B)](ui/DESIGN_SYSTEM.md) — Complete color/typography/spacing/layout/border/shadow tokens, Tailwind v4 `@theme inline` bridge, responsive rules, and `/dev/design-system` preview.
7. [Motion System & Browser Verification (Phase 10C)](ui/MOTION_SYSTEM.md) — Local `@fontsource-variable/inter`, GIF `50ms/frame` timing calibration, restrained `.ff-motion-*` presets, `prefers-reduced-motion`, `/dev/motion` preview, Playwright E2E suite, and Permanent Visual Acceptance Gate.
8. [Shared Component Library (Phase 10D)](ui/SHARED_COMPONENTS.md) — Production UI primitives (`Button`, `IconButton`, `Input`, `SearchInput`, `Checkbox`, `Avatar`, `Badge`, `Tooltip`, `DropdownMenu`, `Popover`, `Dialog`, `Drawer`, `Tabs`, `AppToaster`/`notify`, `Skeleton`, `EmptyState`, `ErrorState`), `/dev/components` preview, and side-by-side reference comparisons.
9. [Workspace Shell & Navigation (Phase 11)](ui/WORKSPACE_IMPLEMENTATION.md) — Production route structure (`/`, `/meetings`, `/tasks`, `/settings`, placeholders, `/meetings/[meetingId]`), `56px`/`250px` `WorkspaceSidebar`, `260px` contextual drawer, `56px` `TopNavigation`, `CaptureMenu`, `ProfileMenu`, and side-by-side comparisons.
10. [Meetings Library (Phase 12)](ui/MEETINGS_LIBRARY_IMPLEMENTATION.md) — Typed REST API client, TanStack Query integration, backend `?source=` filter, date-grouped library rows, avatar-to-checkbox swap, ellipsis menu, lazy `Details >` drawer, and side-by-side reference comparisons.
11. [Authenticated Visual Parity & Theme System (Phase 12B)](ui/AUTHENTICATED_VISUAL_PARITY.md) — Authenticated dark/light token calibration, zero-FOUC `ThemeProvider`, four-region shell (`Ask Fred` right panel, Global Search overlay, Notifications, two-pane `FiltersPopover`), honest placeholder boundaries, and comparison findings.

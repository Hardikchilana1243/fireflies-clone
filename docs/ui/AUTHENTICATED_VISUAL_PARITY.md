# Authenticated Fireflies Visual Parity & Theme System (Phase 12B)

Documents the Phase 12B visual fidelity alignment against the developer-supplied authenticated Fireflies screenshots while keeping all reference images, email addresses, and personal account details strictly outside the public repository.

---

## 1. Visual Authority & Scope

- **Primary Authority (Workspace, Theme, Shell, Filters, Ask Fred, Settings, Tasks):** Developer-supplied authenticated Fireflies screenshots (stored locally outside Git).
- **Secondary Authority (Populated Meeting Rows & Meeting Notepad):** Previously inspected Phase 10A official Fireflies Knowledge Base assets (`notebook_15.png`, `notepad_*`) where the authenticated reference account held zero recorded meetings.
- **Excluded Commercial / Personal Elements:** Temporary Black Friday promotional banner, real billing/upgrade quotas, external OAuth sync (Slack, Gmail, Zoom, Google Meet bots), private notifications, and real user profile details. All workspace profiles use fictional `Alex Morgan` (`alex.morgan@fireflies-demo.local`) demo credentials.

---

## 2. Theme System Architecture (`Dark` / `Light` / `System`)

- **Default Initial State:** `"dark"` (`[data-theme="dark"]` on `<html>`), matching the authenticated Fireflies workspace baseline.
- **Persistence & Zero-FOUC Initialization:**
  - Storage key `"ff-theme"` (`"dark" | "light" | "system"`).
  - Pre-hydration inline `<script>` in `frontend/src/app/layout.tsx` (`<head>`) resolves the active theme before first paint and sets `data-theme` + `color-scheme` cleanly alongside `suppressHydrationWarning` on `<html>`.
  - `ThemeProvider` (`frontend/src/components/providers/theme-provider.tsx`) uses `useSyncExternalStore` + `matchMedia("(prefers-color-scheme: dark)")` subscription so React stays synced cleanly without hydration errors or cascading effect renders.
- **Sampled Dark Palette (`tokens.css`):**
  - `--ff-rail`: `#0e0e0e` (left primary icon rail)
  - `--ff-surface`: `#131313` (topbar, contextual sidebar, library canvas, Ask Fred panel)
  - `--ff-elevated`: `#1e1e1e` (dropdown menus, popovers, dialogs, drawers, notifications, Filters right pane)
  - `--ff-subcard`: `#19191c` (seeded meeting rows, Settings cards, subtle integration cards)
  - `--ff-composer`: `#292929` (Ask Fred bottom composer container)
  - `--ff-brand-tint` / `--ff-brand-ink`: `#1f1c3f` / `#b8a5ff` (selected channel & active filter highlight)
  - `--ff-new-badge-bg` / `--ff-new-badge-text`: `#173836` / `#4ade80` (`Uploads NEW` emerald pill)
  - `--ff-brand`: `#6938ef` (`Capture` CTA and interactive accents)

---

## 3. Four-Region Workspace & Component Corrections

1. **Primary Icon Rail (`WorkspaceSidebar`):** Dark `#0E0E0E` `56px` collapsed / `250px` expanded rail with `Home`, `Meetings`, `Tasks`, `AI Skills`, divider, `Analytics`, `Voice Agents`, `AskFred`, bottom `Invite teammates` dialog trigger, `Integrations`, and `Settings`.
2. **Contextual Meetings Sidebar (`MeetingsContextualSidebar`):** `260px` drawer ordered as `My Meetings`, `All Meetings` (`#1F1C3F` active pill), `Voice Agent Meetings`, `Uploads` (`NEW` badge), and `All channels` (`Create channels to organize your conversations` + `+ Channel` placeholder).
3. **Top Navigation (`TopNavigation`):** `56px` bar with left route title (`Meetings`), right-aligned Global Search icon (`Ctrl + K`) opening a centered dimmed-backdrop Global Search Overlay, `Demo workspace` count indicator, Notifications bell popover, and purple `Capture` dropdown (`Upload transcript (.txt / .vtt)`, `Paste transcript`, `Create manual meeting`, plus honest `Add to live meeting` modal preview & disabled live/recording placeholders).
4. **Central Meetings Library (`MeetingsLibrary` + `FiltersPopover`):**
   - Preserves all **8 real SQLite-backed seeded meetings** (`GET /api/v1/meetings`), date grouping, duration formatting, participant avatars, hover checkbox swap, hover `Details >` drawer, ellipsis actions, and pagination.
   - Adds `Hosted by me | Shared with me` tabs on `My Meetings` scope (explicitly labeled single-user demo adaptation), `Voice Agent Meetings` honest empty placeholder, expandable right-side local title filter, and two-pane `FiltersPopover` (`Participants` single selection + `Date Range` presets + `Captured From` `?source=` wired cleanly, while `Hosted by`, `Duration`, and `Privacy` display honest `Unavailable` notices).
5. **Right Ask Fred Panel (`AskFredPanel`):** Matches header, chat/reset controls, dismissible integration cards, greeting (`Hi Alex!`), suggested prompt chips, and bottom `#292929` composer while refusing to fabricate AI responses.
6. **Settings, Tasks & Home Updates:** `Settings -> Language & Appearance` provides live interactive `Light`, `Dark`, and `System` cards alongside `Recording & Privacy`, `AI Settings`, and `Profile & Workspace`; `/tasks` previews Phase 17 `My Tasks | All Tasks`, `Group by`, and `New task` dialog strictly bounded to `action_items`; `/home` offers a lightweight placeholder assistant screen while `/` keeps redirecting straight to `/meetings`.

---

## 4. Known Approximations

- Custom CSS colors for scrollbar thumbs, secondary borders, and focus rings in dark mode are accessibility-calibrated around screenshot-sampled `#0E0E0E`, `#131313`, `#1E1E1E`, `#292929`, and `#1F1C3F` surfaces since raw authenticated DOM stylesheets were not inspected.
- Exact CSS cubic-bezier curves and durations remain estimated within the Phase 10C 50–250ms motion system and cannot be extracted from static screenshots.
- Keep `/home` and `/tasks` sidebar navigation accessible alongside the primary icon rail so evaluators reach mandatory task routes and assignment tests directly without hunting inside nested menus.

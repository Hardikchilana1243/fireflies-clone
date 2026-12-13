# Fireflies.ai Clone — Workspace Shell, Sidebar & Top Navigation (Phase 11)

This specification documents the production Fireflies workspace shell implemented in Phase 11 across `frontend/src/app/`, `frontend/src/components/workspace/`, and `frontend/src/components/meetings/`.

---

## 1. Production App Router Structure

```
frontend/src/app/
├── layout.tsx                      # RootLayout + Inter Variable + TooltipProvider + AppToaster
├── page.tsx                        # Immediate redirect("/") -> "/meetings" (zero auth/login gate)
├── (workspace)/
│   ├── layout.tsx                  # Shared AppShell wrapping sidebar, contextual rail, topbar
│   ├── meetings/page.tsx           # Meetings Library toolbar + Phase 12 content foundation
│   ├── tasks/page.tsx              # Cross-meeting Tasks overview foundation (Phase 17)
│   ├── settings/page.tsx           # Personal / AI Settings / Workspace placeholder tabs
│   ├── askfred/page.tsx            # Permitted AI chat placeholder
│   ├── ai-skills/page.tsx          # Permitted AI skills placeholder
│   ├── analytics/page.tsx          # Permitted analytics placeholder
│   ├── voice-agents/page.tsx       # Permitted live bot/voice placeholder
│   └── integrations/page.tsx       # Permitted CRM/calendar placeholder
└── meetings/[meetingId]/page.tsx   # Dedicated standalone Notepad shell foundation (Phase 14)
```

- **Isolation of Meeting Notepad:** `meetings/[meetingId]/page.tsx` sits intentionally outside `(workspace)/` so Phase 14 can implement Fireflies' dedicated `#Meetings / <Title>` header, `48px` tool rail, 58%/42% split panels, and docked bottom player without forcing the main library sidebar into the Notepad view.

---

## 2. Workspace Component Architecture

- **`AppShell` (`frontend/src/components/workspace/app-shell.tsx`):**
  - Renders `WorkspaceSidebar` (`56px` collapsed default on `/meetings` matching `notebook_08.png`; `250px` expanded default on `/tasks`, `/settings`, and sibling workspace routes matching `notebook_02.png`, preserving manual expand/collapse toggles across navigation).
  - Automatically renders `MeetingsContextualSidebar` (`260px`) beside the `56px` rail on `/meetings`.
- **`WorkspaceSidebar` & `SidebarNavItem`:**
  - Exact reference navigation ordering (`notebook_02.png`): `Home`, `AskFred` (`NEW` badge), `Meetings`, `Tasks`, `AI Skills` | `Analytics`, `Voice Agents` | bottom-pinned `Integrations`, `Settings`.
  - Uses `--ff-brand-tint` (`#F4F3FF`) + `--ff-brand-hover` (`#5925DC`) active state, `#F2F4F7` subtle hover, `Tooltip side="right"` in collapsed `56px` rail, and modal left `Drawer` below `1024px`.
- **`MeetingsContextualSidebar` (`frontend/src/components/meetings/meetings-contextual-sidebar.tsx`):**
  - `260px` contextual drawer (`--ff-library-channels-width`) matching `notebook_11.png` and `uploads_02.png`: live `Search channels` filter, `All Meetings` (`/meetings`), `Uploads` (`/meetings?source=uploaded`), `Manual Notes` (`/meetings?source=manual`), and read-only placeholder `All channels` entries (avoiding fake multi-user ownership or unneeded channel DB models).
- **`TopNavigation`, `CaptureMenu`, & `ProfileMenu`:**
  - Sticky `56px` header (`--ff-topbar-height`): page title on left, centered `Search by title or keyword` (`Ctrl + K` / `Cmd + K` focuses, `Escape` clears/blurs, `Enter` routes to `/meetings?search=...`), `Invite` placeholder trigger, and `#6938EF` split-style `Capture` dropdown (`Upload Transcript (.txt/.vtt)`, `Paste Transcript`, `New Manual Meeting`, plus disabled bot/recording placeholders).
  - Top-left `ProfileMenu` (`Alex Morgan`, `alex.morgan@fireflies-demo.local`) supports `Profile (Demo User)`, `Settings` navigation, `Workspace Information` modal showing `API_BASE_URL`, and disabled `Sign out (Placeholder)`.

---

## 3. Reference Visual Comparison (`Phase 11` vs `Phase 10A`)

| Reference Asset (`scratch/refs/img/`) | Captured Screenshot (`scratch/verify/phase11/`) | Layout & Dimension Alignment | Differences Corrected / Remaining Limitations |
| --- | --- | --- | --- |
| `notebook_08.png` (`1920px` Library) | `meetings-1920x1080.png`, `meetings-1440x900.png`, `sidebar-collapsed.png` | `56px` collapsed left rail + `260px` contextual drawer + `56px` topbar (`headerHeight: 56`, `sidebarWidth: 56`, `contextualWidth: 260`). | Removed hairline bottom border under `Search channels` strip to flow like `notebook_08.png`. Meeting rows intentionally remain Phase 11 foundation awaiting Phase 12 API integration. |
| `notebook_02.png` (Home Expanded Sidebar) | `sidebar-expanded.png`, `hovered-nav-item.png` | `250px` expanded sidebar width, `M` square avatar switcher + `Home -> AskFred (NEW) -> Meetings -> Tasks -> AI Skills | Analytics -> Voice Agents | Integrations -> Settings`. | `Get AI credits` billing CTA and notification bell with red dot omitted (outside scope). Proprietary Fireflies icons mapped to nearest `lucide-react` outline icons. |
| `notebook_02.png` Topbar & `Capture` CTA | `capture-menu-open.png`, `focused-topbar-search.png` | `Search by title or keyword` + `Ctrl + K` hint, `#F4F3FF`-bordered `Invite`, and `#6938EF` split `Capture v` button. | Widened Capture dropdown menu (`w-64` -> `w-[284px]`) after screenshot inspection showed `(Placeholder)` suffixes truncating with ellipses. |
| `notebook_02.png` Top-left Switcher | `profile-menu-open.png` | `M` `#5C6BC0` avatar + `Alex Morgan` + chevron aligned at top of sidebar. | Auth/logout remain disabled placeholders per assignment spec. |

---

## 4. Permitted Placeholders Preserved

- Non-mandatory routes (`/askfred`, `/ai-skills`, `/analytics`, `/voice-agents`, `/integrations`), `Invite` dialog, `Profile` / `Settings` tabs, and `Bot` / `Live Browser Recording` Capture menu items all honestly identify placeholder scope without fake charts, chats, or credentials.

---

## 5. Pending Phase 12 Integration

- Phase 12 will populate the `/meetings` content container (`MeetingsLibraryFoundation`) with real FastAPI `GET /api/v1/meetings` rows, chronological date groups, participant `AvatarGroup`s, hover-revealed `[...] [Details >]` actions, row ellipsis menu (`Share`, `Copy Link`, `Edit`, `Delete`), right `Details >` drawer, and links to `/meetings/[meetingId]`.

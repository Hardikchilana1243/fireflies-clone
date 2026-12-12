# Fireflies.ai Clone — Screen, Layout, Color & Typography Specifications

> **Status Tags Used:**
> - `[Verified visual]` — Directly seen or pixel-sampled from official 2026/2025 PNG screenshots.
> - `[Confirmed doc text]` — Explicitly stated in official `guide.fireflies.ai` documentation.
> - `[Estimated from reference]` — Visually estimated proportions from `1920px` reference screenshots (subject to Phase 10B CSS token refinement).
> - `[Assignment adaptation]` — Mandatory assignment workflow designed in Fireflies' component language where native Fireflies differs (e.g., pasted/TXT transcript import vs audio-only upload, manual participant editor).
> - `[Unknown / Phase 10B]` — Exact browser CSS metrics unavailable without live DOM `getComputedStyle`.

---

## 1. Typography & Color Palette Baseline

### 1.1 Typography
- **Font Family:** `Inter` (`sans-serif`), matching Fireflies Knowledge Base `@font-face` (`Inter`, weights `100–900`) and crisp geometric sans-serif rendering across all 2026 workspace screenshots (`[Verified visual]` + `[Confirmed doc text]`). Note: keep Google Fonts optional/self-hosted or clean system fallback to prevent offline `next build` failures (per Phase 1 build rule).
- **Hierarchy (`[Estimated from reference]`):**
  - Page / Meeting Detail Title (`h1`): `20px–24px`, `font-semibold` (`600`), tight tracking, `#101828` / `#1D2939`.
  - Section Heading (`Overview`, `Notes`, `Action items`, `Smart Search`): `14px–16px`, `font-semibold` (`600`).
  - Meeting Card Title (Library): `14px–15px`, `font-semibold` (`600`), single-line truncation on overflow.
  - Transcript Body & Summary Bullets: `14px`, `font-normal` (`400`), `leading-relaxed` (`~1.55–1.6`).
  - Metadata, Timestamps, Sidebar Items, Filter Labels: `12px–13px`, `font-medium` (`500`) / `tabular-nums` for `00:00 / 10:28` timers.

### 1.2 Pixel-Sampled & Observed Color Tokens (`[Verified visual]`)
| Semantic Role | Measured / Observed Value | Where Verified |
| --- | --- | --- |
| **Primary Brand Violet / CTA Fill** | `#6938EF` / `#623AE6` | `Capture v` button (`notebook_02.png`), `Share` & Play circle (`notepad_04.png`) |
| **Active Brand Ink / Accent Text** | `#5925DC` | Active `# My Meetings` channel label (`notebook_15.png`), `Customize Notes` link |
| **Active Lavender Pill Tint** | `#F4F3FF` | Active channel background (`notebook_15.png`) |
| **Primary Surface (Cards, Topbar, Player, Panels)** | `#FFFFFF` | Meeting cards, Notepad panels, top header, bottom player bar |
| **Secondary Sidebar / Rail Background** | `#FCFCFD` | Left icon rail and Channels drawer (`notebook_02.png`, `notebook_12.png`) |
| **Subtle Hover / Active Neutral Pill** | `#F2F4F7` | Active `Home` nav pill (`notebook_02.png`), secondary hover chips |
| **Input / Search Fill** | `#F9FAFB` | Global search & local search inputs (`notebook_02.png`) |
| **Hairline Border / Divider** | `~#EAECF0` / `#E5E7EB` | `[Estimated from reference]` Card outlines, topbar/sidebar/split dividers |
| **Primary Ink / Transcript Text** | `#334054` (and `#101828` headings) | Transcript utterance ink (`search_07.png`) |
| **Secondary / Metadata Ink** | `~#667085` | `[Estimated from reference]` Date, duration, host name, muted labels |
| **Participant Square Avatar Default** | `#5C6BC0` (plus backend per-speaker palette `#6366f1`, `#ec4899`, `#10b981`, etc.) | Meeting card avatar (`notebook_15.png`) & transcript badges |
| **Active Spoken Transcript Highlight** | `#C11574` text on `#FFFAEA` cream highlight | Active sentence highlight (`search_07.png`) |
| **Clickable Timestamp Link** | Indigo/Blue underlined (`00:00`, `(03:43)`) | Transcript turns & timestamped summary notes (`notepad_03.png`) |
| **Destructive Action Red** | `#B73026` / `#BC3E34` | `Delete` action inside ellipsis menu (`notebook_17.png`) |

---

## 2. Workspace Navigation Shell (`FF-LIB-01`, `FF-LIB-02`)

- **Two-Mode Left Sidebar (`[Verified visual]`):**
  1. **Expanded Mode (Landing / Tasks / Settings):** `~240px–268px` `[Estimated from reference]`, `#FCFCFD` background, right hairline border.
     - Top workspace selector: `28px` rounded-md purple square badge + workspace title (`Fireflies Workspace`) + chevron.
     - Primary group: `Meetings` (active `#F4F3FF` / `#F2F4F7` pill), `Tasks` (functional tasks overview), `Home` / `AskFred` / `AI Skills` / `Analytics` / `Voice Agents` (explicit placeholders or future shortcuts).
     - Bottom pinned group: `Integrations` (placeholder), `Settings` (functional placeholder view).
  2. **Collapsed Icon Rail (`~56px` width `[Estimated from reference]`):** Automatically used inside `/meetings` (paired with `~260px` Channels/Quick-Filter drawer) and inside `/meetings/[meetingId]` (paired with the collapsible tool sidebar), maximizing reading space.
- **Top Header Bar (`~52px–56px` height `[Estimated from reference]`, `#FFFFFF`, bottom border, sticky):**
  - Left: Page title (`Meetings`) or Meeting breadcrumb (`#All Meetings / <Title> ...`).
  - Center (on Library): `Search by title or keyword` input (`#F9FAFB` fill, `Ctrl + K` shortcut hint badge on right).
  - Right: `+ Create / Import` or solid purple `Capture v` split action button (`#6938EF`, opens Create Meeting / Paste Transcript / Upload TXT-VTT modal `[Assignment adaptation]`), plus notification bell & user avatar placeholder (`M`).

---

## 3. Meetings Library Screen (`FF-LIB-02`, `FF-FILTER-01`, `FF-MENU-01`)

- **Secondary Channel / Library Drawer (`~250px–280px` `[Estimated from reference]`, collapsible on smaller screens):**
  - `All Meetings` (`/`), `Recent / Uploaded` (`source="uploaded"`), `Manual Meetings` (`source="manual"`) `[Assignment adaptation mapping backend MeetingSource]`.
  - Clean channel-style presentation (`# All Meetings`, `Uploads`, etc.) with active `#F4F3FF` pill and `#5925DC` text.
- **Library Filter Toolbar (`[Verified visual]`):**
  - Segmented toggle or sort control (`Newest first | Oldest first` matching backend `sort=newest|oldest`; Fireflies shows `[Hosted by me | Shared with me]` here — adapted for recency sort / source quick filter `[Assignment adaptation]`).
  - `Filters` button: Opens two-pane dropdown popover (`[Verified visual]` `notebook_12.png`) with categories on left (`Participants`, `Date Range`, `Source` — adapting `Hosted by` / `Duration` / `Captured From` to real backend parameters `participant`, `date_from`, `date_to`, plus client/optional helpers) and searchable multi/single selection or preset date inputs (`Today`, `Last 7 Days`, `Last 30 Days`, `Custom Range`) + `Clear All Filters` footer button.
  - Applied filter chips row + `×` dismiss icon (`[Confirmed doc text]`).
  - Right-aligned square `Search` icon button / inline local search input filtering meeting titles as user types (`?search=`).
- **Date-Grouped Meeting Cards (`[Verified visual]` `notebook_15.png`):**
  - Grouped chronologically under sticky/clean date headings (`Tue, Jul 28`, `Thu, Jul 23`) with subtle right-aligned summary count/action.
  - Each meeting row is a `#FFFFFF` rounded-lg bordered card (`px-4 py-3.5`, `8px–12px` vertical gap `[Estimated from reference]`):
    - **Left:** `36px` rounded-md square initial avatar (`#5C6BC0` or primary host color).
    - **Center:**
      - Line 1: Meeting title (`font-semibold`) + subtle `>` chevron + capture/source indicator icon (`Upload` arrow / `Manual` note / `Seeded` mic `[Confirmed doc text]`).
      - Line 2: Compact metadata line (`Dec 11 · 4:30 PM · 5 min · 4 participants` + participant avatar stack `[Assignment enhancement for mandatory participant visibility]`).
    - **Right (Hover-Revealed `[Verified visual]` `notebook_15.png`):** Outlined `[ ... ]` action menu button + `[ Details > ]` slide-over drawer trigger.
  - **Ellipsis (`...`) Menu (`notebook_17.png`):** `Open Notepad`, `Edit Metadata & Participants`, `Copy Summary`, hairline divider, red `Delete` (`#B73026`).
  - **Right `Details >` Drawer (`notebook_16.gif` + `[Confirmed doc text]`):** Shows meeting title, date/time, duration, source, AI overview snippet, and full participant list with roles/emails without leaving the library.
- **Empty, Search-Miss, Loading & Error States:**
  - Loading: Shimmering card skeletons matching meeting card geometry.
  - Empty / No Filter Matches: Centered clean Fireflies-styled empty card with `Clear filters` or `+ Import transcript` CTA.

---

## 4. Meeting Detail / Notepad Workspace (`FF-DETAIL-01`, `FF-TRANSCRIPT-01`, `FF-SUMMARY-01`, `FF-PLAYER-01`)

### 4.1 Workspace Frame
- **Top Breadcrumb Header (`~48px`–`52px`):**
  - Left: `≡` toggle (back/sidebar toggle), `#Meetings / <Meeting Title>` (editable or truncated with tooltip), `(⋯)` button opening dropdown (`Regenerate notes`, `Edit metadata & participants`, `Delete meeting`).
  - Right: `Edit` / `Copy` quick buttons + primary `#623AE6` action button (`+ Add Task` or `Share` placeholder) + avatar badge.
- **Collapsible Left Tool Icon Rail (`~48px` wide `[Verified visual]` `notepad_03.png`):**
  - Icons for:
    1. **Transcript Search / Filters** (magnifying glass — opens quick filter/topic jump drawer `[Assignment adaptation of Smart Search]`)
    2. **Chapters / Index** (bookmark-tabs icon — opens/jumps to timestamped chapters)
    3. **Notes / Summary** focus toggle
    4. **Tasks** focus/jump
  - Clicking an icon toggles an expandable `~260px–280px` drawer (`[Verified visual]` `notepad_04.png`) without breaking the two-panel core.

### 4.2 Two-Panel Split Body (`~58%` Left Summary / `~42%` Right Transcript `[Estimated from reference]`)
1. **Left Panel — Summary, Topics, Chapters & Action Items (`#FFFFFF`, scrollable):**
   - Top header row (`notepad_04.png`, `summaries_04.png`): `[Notes | Chapters]` or summary mode header + top-right `[⛶]` expand-panel toggle.
   - Meeting H1 Title + metadata bar (host/participant avatar stack + count, formatted UTC->local date & duration, source badge, `[Video]` / `[Simulated Audio]` indicator button).
   - Summary toolbar: `✨ Regenerate` / `Customize` action, 📋 `Copy Notes`, `✏️ Edit` inline toggle.
   - **Key Topics Pills (`#F3F4F6` rounded badges `[Verified visual]` `notepad_05.png`):** Interactive topic tags with add/remove/edit modal or inline controls backed by `/topics`.
   - **Meeting Overview:** Paragraph summary with `heuristic`/`seeded`/`manual` provenance badge.
   - **Structured Notes:** Sanitized Markdown rendering (`## Key Discussion Points`, `## Decisions Made`, `## Next Steps`) or inline textarea/Markdown edit mode saving via `PATCH /summary`.
   - **Timestamped Chapters:** Chronological clickable chapter rows (`00:00 — Topic Title` + short description) that seek playback directly to `chapter.start_ms` + add/edit/delete controls backed by `/chapters`.
   - **Action Items:** Interactive checklist items backed by `/action-items`:
     - Checkbox (optimistic/validated `PATCH /action-items/{id}` setting `is_completed`), task description, assignee selector chip (same-meeting participants or unassigned), optional `due_date` badge, inline edit & delete buttons, and `+ Add Action Item` inline form.

2. **Right Panel — Interactive Transcript (`#FFFFFF`, hairline left border, scrollable):**
   - Top tabs: `Transcript` (vivid purple active bottom border) | `Details / Info` + top-right `✏️ Edit` toggle (`notepad_03.png`, `notepad_05.png`).
   - Search input directly below tabs (`🔍 Search transcript...`): live/enter filter matching backend `?search=` + local highlighted occurrences (`#FFFAEA` background / `#C11574` active match) + match counter (`1/6`, prev/next arrows, clear `×` inspired by `search_04.png`).
   - **Transcript Segment Rows (`[Verified visual]` `notepad_03.png`, `search_07.png`):**
     - Header line per turn: `22px–24px` colored rounded-md speaker initial badge (`participant.avatar_color` or deterministic color) + `Speaker Name` (`font-medium`) + `·` + clickable blue underlined timestamp (`00:00`, formatted from `start_ms`).
     - Utterance text below (`#334054`), clicking segment or timestamp seeks playback to `start_ms`.
     - **Active Playback Highlight:** Active segment (`start_ms <= currentTimeMs < end_ms`) displays soft lavender/cream highlight (`#F4F3FF` / `#FFFAEA`) and emphasized speaker/text styling (`#C11574` / `#5925DC`), scrolling smoothly into view unless user manually scrolled away (which surfaces the floating `^ Sync with audio` pill seen in `notepad_03.png`!).
     - **Inline Segment Edit Mode:** Editing text, speaker dropdown, or timestamps saves via `PATCH /meetings/{id}/transcript/{segment_id}` (plus `+ Add Segment` and segment delete).

### 4.3 Docked Bottom Media Player Bar (`~54px–56px` height `[Verified visual]` `notepad_06.png`, `search_07.png`)
- Fixed/docked across bottom edge (`#FFFFFF`, hairline top border + `3px` interactive purple seek progress track `#6938EF` running across the top edge).
- **Left:** `tabular-nums` time readout (`01:12 / 04:49`) + mode pill (`Audio` / `Video` / `Simulated Playback` when `media_url === null` — never misrepresenting simulated timer playback as a real recording).
- **Center:** Playback speed selector (`0.75x`, `1x`, `1.25x`, `1.5x`, `2x`), Skip back `10s` (`↺`), Solid `#623AE6` circular Play/Pause button (`36px–40px`, tooltip `Play (Space)`), Skip forward `10s` (`↻`).
- **Right:** Volume/mute (native media mode) or Jump-to-active-segment sync control.
- **Unit Contract:** UI converts persisted integer `ms` (`start_ms`, `end_ms`) <-> HTML5 `<audio>`/`<video>` seconds via `ms / 1000` and `Math.round(currentTime * 1000)`.

---

## 5. Meeting Creation, Import & Management Modals (`FF-UPLOAD-01`, `FF-MENU-01`) `[Assignment adaptation]`

- **Create / Import Meeting Dialog** (triggered from topbar `+ Capture` / `+ New Meeting` button):
  - Tabbed modal matching Fireflies' card/border/purple-CTA language:
    1. **Upload Transcript (`.txt` / `.vtt`):** Dashed purple dropzone (`FF-UPLOAD-01` styling: `#F9F8FF` fill, `#6938EF` dashed border, `Browse Files`), Title, Meeting Date/Time, optional Description -> `POST /api/v1/meetings/import/file` (`413`/`415`/`422` inline feedback).
    2. **Paste Transcript:** Title, Meeting Date/Time, optional Description, large monospace/sans textarea with format examples (`[00:00] Speaker: ...` or `Speaker: ...` or plain text) -> `POST /api/v1/meetings/import/text`.
    3. **Create Empty / Manual Meeting:** Title, Date, Duration, Description, dynamic Participants rows -> `POST /api/v1/meetings`.
- **Edit Meeting & Participants Dialog:** Pre-populated metadata + editable participant list (`name`, `email`, `role`, `avatar_color`, add/remove rows; surfaces backend `409 Conflict` clearly if removing a transcript speaker).
- **Delete Meeting Confirmation Dialog:** Clean alert modal warning that transcript, summary, chapters, topics, and action items will be permanently removed, with red `#B73026` `Delete` button (`FF-MENU-01`).
- **Regenerate Intelligence Confirmation Dialog:** Explains summary, topics, and chapters will be regenerated from the current transcript while **preserving existing action items** (`confirm_overwrite: true`), with optional checkbox `Include newly detected tasks`.

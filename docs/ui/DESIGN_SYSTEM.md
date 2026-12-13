# Fireflies.ai Clone — Design System Specification (Phase 10B)

This specification defines the centralized visual tokens, typography hierarchy, compact spacing, layout dimensions, surface/shadow rules, responsive adaptations, and accessibility foundations implemented in:
- `frontend/src/styles/tokens.css`
- `frontend/src/styles/base.css`
- `frontend/src/styles/typography.css`
- `frontend/src/app/globals.css` (Tailwind v4 CSS-first `@theme inline` bridge)

---

## 1. Evidence & Verification Policy

- **Sampled:** Exact hex colors pixel-sampled directly from official 2026 (`notebook_02.png`, `notebook_15.png`, `notebook_17.png`, `notepad_03.png`, `notepad_04.png`) and 2025 supplement (`search_07.png`) Fireflies PNG screenshots.
- **Estimated:** Layout dimensions, spacing rhythm, and typography sizes visually estimated from `1920px` reference screenshots.
- **Proposed:** Accessible supporting hover, disabled, warning/success, and keyword-search highlight tokens where static images did not expose those states.
- **Font Loading:** Bundles `@fontsource-variable/inter` (`"Inter Variable"`, SIL Open Font License 1.1) locally via `frontend/src/app/layout.tsx` with system UI fallbacks (`ui-sans-serif, system-ui, -apple-system, ...`) and zero runtime/build-time Google Fonts network requests. Verified in Chromium via `document.fonts.check()` (Phase 10C).
- **Motion Tokens & Presets:** Section 6 of `tokens.css` plus `frontend/src/styles/motion.css` are specified in [MOTION_SYSTEM.md](MOTION_SYSTEM.md).

---

## 2. Complete Color Token Table

| CSS Variable | Tailwind v4 Utility | Hex / Value | Evidence | Usage |
| --- | --- | --- | --- | --- |
| `--ff-brand` | `bg-ff-brand`, `text-ff-brand` | `#6938EF` | Sampled (`notebook_02.png`) | Primary CTA fill (`Capture`, `+ New`) |
| `--ff-brand-alt` | `bg-ff-brand-alt` | `#623AE6` | Sampled (`notepad_04.png`) | Notepad `Share` & circular Play CTA |
| `--ff-brand-hover` | `hover:bg-ff-brand-hover`, `text-ff-brand-hover` | `#5925DC` | Sampled (`notebook_15.png`) | Active channel ink & deep CTA hover |
| `--ff-brand-tint` | `bg-ff-brand-tint` | `#F4F3FF` | Sampled (`notebook_15.png`) | Active channel / selection pill bg |
| `--ff-brand-tint-hover` | `hover:bg-ff-brand-tint-hover` | `#EBE9FE` | Proposed | Hover fill on active lavender pill |
| `--ff-focus-ring` | `ring-ff-focus-ring` | `#7A5AF8` | Sampled (`notepad_03.png`) | `:focus-visible` outline & active highlight |
| `--ff-surface` | `bg-ff-surface` | `#FFFFFF` | Sampled | Main surface, cards, topbar, player bar |
| `--ff-rail` | `bg-ff-rail` | `#FCFCFD` | Sampled (`notebook_02.png`, `12.png`) | Left icon rail & channels sidebar |
| `--ff-input` | `bg-ff-input` | `#F9FAFB` | Sampled (`notebook_02.png`, `15.png`) | Search inputs & hovered card bg |
| `--ff-neutral-active` | `bg-ff-neutral-active` | `#F2F4F7` | Sampled (`notebook_02.png`) | Neutral active nav pill (`Home`) |
| `--ff-hover-surface` | `hover:bg-ff-hover` | `#F9FAFB` | Sampled (`notebook_15.png`) | Row & neutral button hover fill |
| `--ff-selected-surface` | `bg-ff-selected` | `#F4F3FF` | Sampled | Selected sidebar/filter item fill |
| `--ff-border` | `border-ff-border` | `#EAECF0` | Sampled (`notebook_02.png`) | Primary hairline border (cards, headers) |
| `--ff-border-subtle` | `border-ff-border-subtle` | `#F2F4F7` | Sampled (`notebook_02.png`) | Inner sidebar/menu dividers |
| `--ff-border-strong` | `border-ff-border-strong` | `#D0D5DD` | Proposed | Form inputs & outlined buttons |
| `--ff-border-active` | `border-ff-border-active` | `#6938EF` | Sampled | Active filter / tab underline border |
| `--ff-heading` | `text-ff-heading` | `#101828` | Sampled (`notebook_15.png`) | Titles, H1/H2 headings, speaker names |
| `--ff-ink` | `text-ff-ink` | `#334054` | Sampled (`search_07.png`) | Primary body & transcript dialogue ink |
| `--ff-ink-secondary` | `text-ff-ink-secondary` | `#475467` | Proposed | Supporting captions & descriptions |
| `--ff-ink-muted` | `text-ff-ink-muted` | `#667085` | Sampled (`notebook_15.png`) | Dates, durations, hosts, muted counts |
| `--ff-ink-disabled` | `text-ff-ink-disabled` | `#98A2B3` | Proposed | Placeholders & disabled labels |
| `--ff-link` | `text-ff-link` | `#175CD3` | Sampled (`notepad_03.png`) | Clickable transcript timestamps |
| `--ff-link-hover` | `hover:text-ff-link-hover` | `#1849A9` | Proposed | Timestamp hover state |
| `--ff-avatar-indigo` | `bg-ff-avatar-indigo` | `#5C6BC0` | Sampled (`notebook_15.png`) | Default meeting card square avatar |
| `--ff-active-line` | `text-ff-active-line` | `#C11574` | Sampled (`search_07.png`) | Active playback spoken text ink |
| `--ff-active-bg` | `bg-ff-active-bg` | `#FFFAEA` | Sampled (`search_07.png`) | Active playback segment background |
| `--ff-search-match-bg` | `bg-ff-search-match-bg` | `#FEF08A` | Proposed | Inline transcript keyword search hit |
| `--ff-search-match-ink` | `text-ff-search-match-ink` | `#101828` | Proposed | High-contrast ink over keyword match |
| `--ff-danger` | `text-ff-danger` | `#B73026` | Sampled (`notebook_17.png`) | Destructive Delete label & icon |
| `--ff-danger-hover` | `hover:bg-ff-danger-hover` | `#9A241C` | Proposed | Destructive modal button hover |
| `--ff-danger-tint` | `bg-ff-danger-tint` | `#FEF3F2` | Proposed | Error/destructive tint bg |
| `--ff-success` | `text-ff-success` | `#027A48` | Proposed | Success toast & completed status |
| `--ff-success-tint` | `bg-ff-success-tint` | `#ECFDF3` | Proposed | Success pill bg |
| `--ff-warning` | `text-ff-warning` | `#B54708` | Proposed | Pending/processing status ink |
| `--ff-warning-tint` | `bg-ff-warning-tint` | `#FFFAEB` | Proposed | Pending/processing pill bg |
| `--ff-tooltip-bg` | CSS var | `#FFFFFF` | Sampled (`search_07.png`) | Floating shortcut tooltip pill (`Play Space`) |
| `--ff-backdrop` | CSS var | `rgba(16, 24, 40, 0.45)` | Proposed | Dialog/drawer dimmed backdrop |

---

## 3. Typography Hierarchy & Font Strategy

- **Font Stack:** `--ff-font-sans` (`"Inter"`, system sans fallbacks) and `--ff-font-mono`. No remote Google Font network requests at `next build`.
- **Tabular Timestamps:** `.ff-tabular-time` and `.ff-timestamp` enable `font-variant-numeric: tabular-nums` so running playback timers (`01:12 / 04:49`) never jitter horizontally.

| Utility Class | Size / Line-Height (`[Estimated]`) | Weight | Usage |
| --- | --- | --- | --- |
| `.ff-heading-page` | `20px` (`1.25rem`) / `1.3` | `600` | Top workspace section title (`Meetings`) |
| `.ff-heading-meeting` | `22px` (`1.375rem`) / `1.3` | `600` | Notepad H1 meeting title |
| `.ff-heading-section` | `15px` (`0.9375rem`) / `1.4` | `600` | `Overview`, `Notes`, `Action items` headers |
| `.ff-row-title` | `14px` (`0.875rem`) / `1.4` | `600` | Meeting library row titles |
| `.ff-body` / `.ff-transcript-text` | `14px` (`0.875rem`) / `1.55` | `400` | Summary bullets & transcript dialogue |
| `.ff-transcript-speaker` | `13px` (`0.8125rem`) / `1.4` | `600` | Speaker labels above turns |
| `.ff-nav-label` / `.ff-btn-text` / `.ff-form-label` | `13px` (`0.8125rem`) / `1.4` | `500` | Sidebar items, buttons, form labels |
| `.ff-meta` / `.ff-timestamp` | `12px` (`0.75rem`) / `1.4` | `400` / `500` | Date/duration metadata & clickable `00:18` links |

---

## 4. Spacing, Layout Dimensions, Borders & Shadows

### 4.1 Compact Spacing Scale
Base scale (`[Estimated]`): `2px`, `4px`, `6px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `40px`, plus semantic spacing tokens (`--ff-space-row-x: 16px`, `--ff-space-row-y: 12px`, `--ff-space-row-gap: 8px`, `--ff-space-panel-x: 24px`, `--ff-space-panel-y: 20px`, `--ff-space-segment-gap: 14px`).

### 4.2 Layout Dimensions (`[Estimated from 1920px references]`)
- Workspace rail: `56px` | Expanded sidebar: `250px` | Channels drawer: `260px` | Topbar: `56px`
- Notepad left tool rail: `48px` | Smart Search drawer: `270px` | Notepad header: `52px`
- Two-panel ratio: `58%` Summary / `42%` Transcript (`min-width: 360px` / `320px`, `1px` divider)
- Docked player height: `54px` (`.ff-player-safe-pad` prevents last transcript segment overlap)
- Details drawer: `360px` | Meeting avatar: `36px` | Speaker avatar: `24px`
- Controls: `30px` small btn, `36px` default btn/input, `32px` icon button, `76px` min meeting row height

### 4.3 Borders, Radii & Shadows
- Cards stay flat `#FFFFFF` with `1px solid var(--ff-border)` (`--ff-radius-md: 8px`).
- Inputs/buttons/avatars use `--ff-radius-sm: 6px`; dialogs use `--ff-radius-lg: 12px`.
- Elevation shadows (`--ff-shadow-dropdown`, `--ff-shadow-dialog`, `--ff-shadow-drawer`) are reserved strictly for overlays and side drawers.

---

## 5. Responsive Foundations, Accessibility & Pending Phase 10C Motion

- **Responsive Breakpoints (`[Assignment adaptation]`):** Primary fidelity targets `1920px`, `1440px`, and `1280px` desktop widths; at `<= 1279px` drawer/panel minimums compact; at `<= 1024px` `.ff-notepad-split` stacks cleanly to `1fr` with independent `.ff-scroll-region` containers (`min-width: 0; min-height: 0`).
- **Accessibility:** Visible `2px solid #7A5AF8` `:focus-visible` outlines, consistent disabled `0.55` opacity, semantic contrast (`#101828` / `#334054` on `#FFFFFF`, `#C11574` on `#FFFAEA`), and `prefers-reduced-motion: reduce` fallback.
- **Phase 10C Motion Slot:** `tokens.css` reserves section 6 for motion durations and easing curves to be implemented cleanly in Phase 10C (`src/styles/motion.css`) without unverified timing assumptions.

---

## 6. Design System Preview

- **Internal Route:** `/dev/design-system` (`frontend/src/app/dev/design-system/page.tsx`)
- **Production Guard:** Calls Next.js `notFound()` when `process.env.NODE_ENV === "production"`, remaining strictly a development inspection tool.
- **Typography Layering (Phase 10C):** `typography.css` rules sit inside `@layer components` so Tailwind color utilities (e.g., `text-ff-active-line`) cleanly override default text colors.

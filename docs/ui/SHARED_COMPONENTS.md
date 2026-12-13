# Fireflies.ai Clone — Shared Reusable UI Component Library (Phase 10D)

This document catalogs the production-ready Fireflies UI primitives in `frontend/src/components/ui/` and integration utility `frontend/src/lib/cn.ts` constructed on top of the Phase 10B design system (`tokens.css`, `typography.css`, `base.css`) and Phase 10C motion system (`motion.css`).

---

## 1. Dependencies Added

| Package | Role | Reference / Styling Boundary |
| --- | --- | --- |
| `lucide-react` | Thin-stroke outline UI icons (`Search`, `MoreHorizontal`, `Filter`, `Trash2`, `Play`, etc.) | Styled exclusively with `--ff-*` tokens |
| `@radix-ui/react-dialog` | Modal `Dialog`, `ConfirmDialog`, and modal `Drawer` with portal, scroll lock, and focus trapping | Custom `--ff-backdrop`, `--ff-shadow-dialog`, `.ff-motion-backdrop`, `.ff-motion-dialog` |
| `@radix-ui/react-dropdown-menu` | `DropdownMenu` menus (`...`, `Capture`, `Sort`) with arrow-key navigation & viewport collision | Custom `--ff-shadow-dropdown` & `.ff-motion-menu` |
| `@radix-ui/react-popover` | Two-pane `Filters` popover with outside-click & Escape dismissal | `.ff-motion-menu` & `--ff-shadow-dropdown` |
| `@radix-ui/react-tabs` | `underline` (`Transcript \| Details`) and `segmented` (`Notes \| Chapters`) tabs | `#6938EF` active indicator & hairline borders |
| `@radix-ui/react-tooltip` | Hover/focus `Tooltip` with `--ff-tooltip-delay` (`200ms`) & Escape dismissal | Crisp `#FFFFFF` pill & `.ff-motion-tooltip` |
| `@radix-ui/react-checkbox` | `Checkbox` supporting checked, unchecked, and indeterminate states | `rounded-ff-xs`, `#6938EF` fill, `.ff-motion-checkbox` |
| `sonner` | Non-focus-stealing global toast stack (`AppToaster`, `notify`) | `#FFFFFF` card, `#EAECF0` border, semantic Lucide icons |
| `clsx` + `tailwind-merge` | Predictable `cn()` class merge helper (`frontend/src/lib/cn.ts`) | Zero competing CSS framework introduced |

---

## 2. Component Inventory & Props

All primitives are exported via `frontend/src/components/ui/index.ts`.

| File | Exports | Key Variants / Features | Motion Class |
| --- | --- | --- | --- |
| `button.tsx` | `Button` | `variant`: `primary \| secondary \| ghost \| destructive \| link`; `size`: `sm` (`30px`) \| `md` (`36px`); `loading`, `leadingIcon`, `trailingIcon`, `type="button"` default | `.ff-motion-control` |
| `icon-button.tsx` | `IconButton` | Required `aria-label`; `variant`: `outline \| ghost \| brand \| danger`; `size`: `sm` (`28px`) \| `md` (`32px`) \| `lg` (`38px`); `shape`: `square \| circle`; `active`, `loading` | `.ff-motion-control` |
| `input.tsx` | `Input`, `Textarea`, `FieldLabel`, `FieldError` | `36px` compact height (`Input`), `error` state (`--ff-danger` + `role="alert"`), accessible `:focus-visible` ring, `required` mark | `.ff-motion-control` |
| `search-input.tsx` | `SearchInput` | `#F9FAFB` fill, leading search icon, `shortcutHint` (`Ctrl + K`), animated clear (`×`) button focusing input, `expanded` width toggle, hides native browser clear `×` | `.ff-motion-search`, `.ff-motion-search-clear` |
| `checkbox.tsx` | `Checkbox` | `checked: boolean \| "indeterminate"`, `disabled`, `label`, `description`, `strikeWhenChecked` for action items | `.ff-motion-checkbox` |
| `avatar.tsx` | `Avatar`, `AvatarGroup`, helpers | Initial extraction, deterministic Fireflies palette fallback (`#5C6BC0`), `shape`: `square` (`36px`) \| `circle` (`24px`), overlapping `AvatarGroup` + `+N` badge | — |
| `badge.tsx` | `Badge`, `FilterChip` | `Badge` variants (`neutral \| brand \| success \| warning \| danger \| topic`); `FilterChip` with `prefix`, `label`, and `onRemove` (`×`) button | `.ff-motion-control` |
| `tooltip.tsx` | `Tooltip`, `TooltipProvider`, `TooltipContent` | Hover & keyboard focus trigger, `200ms` delay (`--ff-tooltip-delay`), optional `shortcut` hint, `collisionPadding`, non-interactive portal | `.ff-motion-tooltip` |
| `dropdown-menu.tsx` | `DropdownMenu*` | Leading icon, `selected` checkmark, `destructive` (`#B73026`), `shortcut`, separators, checkbox/radio items, arrow-key navigation & Escape | `.ff-motion-menu`, `.ff-motion-control` |
| `popover.tsx` | `Popover*` | Floating portal popover with collision handling, Escape, and outside-click dismissal (used for `Filters`) | `.ff-motion-menu` |
| `dialog.tsx` | `Dialog*`, `ConfirmDialog` | `sm`/`md`/`lg` modal sizing, `dismissDisabled` during saves, focus trap, Escape & backdrop dismissal, `ConfirmDialog` (`default \| destructive`) with external trigger focus restoration | `.ff-motion-backdrop`, `.ff-motion-dialog` |
| `drawer.tsx` | `Drawer` | `side`: `right \| left`; configurable `width` (`--ff-details-drawer-width` `360px` / `--ff-smart-search-width` `270px`); `modal={true \| false}` | `.ff-motion-drawer`, `.ff-motion-backdrop` |
| `tabs.tsx` | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` | `underline` (`#6938EF` bottom bar) and `segmented` (`#FCFCFD` track + white active tab), arrow-key nav, `disabled` tab support | `.ff-motion-control` |
| `toast.tsx` | `AppToaster`, `notify`, `toast` | Mounted in `RootLayout`; `notify.success/error/info/warning/dismiss`, up to `4` bottom-right stacked notifications, manual close & auto-dismiss | CSS Sonner transition |
| `skeleton.tsx` | `Skeleton`, `MeetingRowSkeleton`, `TranscriptSegmentSkeleton`, `SummarySkeleton` | Neutral `#F2F4F7` placeholders matching Fireflies card/segment geometry with `motion-reduce:animate-none` | `animate-pulse` (`reduced-motion` safe) |
| `empty-state.tsx` | `EmptyState` | Neutral bordered card for empty meetings, filter misses, or zero tasks (`icon`, `title`, `description`, optional `action`) | — |
| `error-state.tsx` | `ErrorState` | `role="alert"` inline failure card with optional `onRetry` + loading spinner | `.ff-motion-control` |

---

## 3. Accessibility Highlights

- **Root Integration:** `frontend/src/app/layout.tsx` wraps `{children}` inside `<TooltipProvider delayDuration={200}>` and mounts `<AppToaster />`.
- **Keyboard Operability:** Icon-only buttons enforce a required `aria-label`; dropdowns and tabs support arrow keys; dialogs trap focus, block accidental dismissal when `loading` (`dismissDisabled`), and restore focus when closed.
- **Controlled Confirmation Restoration:** Because `@radix-ui/react-dialog` skips focus restoration when a controlled modal opens from an external button without `<DialogTrigger>`, `ConfirmDialog` tracks the opener element cleanly across `focusin` events and restores focus on close inside `requestAnimationFrame` once dialog `inert`/overlay guards clear.
- **Modal vs Non-Modal Drawers:** `Drawer` supports `modal={true}` (focus trap + backdrop for `Details >` or narrow navigation) and `modal={false}` (persistent non-modal Notepad tool panel without stealing scroll or page clicks).

---

## 4. Reference Visual Comparison & Corrections Applied

Rendered Playwright screenshots of `/dev/components` (`1920x1080` and `1440x900`) were visually inspected against Phase 10A Fireflies baselines (`notebook_12.png`, `notebook_15.png`, `notebook_17.png`, `notepad_03.png`, `notepad_04.png`, `search_07.png`):

| Comparison Pair | Observed Match | Differences Found & Corrections Applied / Remaining |
| --- | --- | --- |
| `components-1440x900.png` top search vs `notebook_02.png` (`FF-LIB-01`) | Crisp `#F9FAFB` search box with right-aligned `[Ctrl + K]` key hint and solid `#6938EF` `Capture v` button | Initial `pr-16` on `270px` topbar allowed `"keyword"` placeholder text to sit tight against `[Ctrl + K]`; corrected to `pr-[72px]` (`search-input.tsx`) and `w-[290px]` (`ComponentShowcaseClient.tsx`). |
| `components-dropdown-open.png` vs `notebook_17.png` (`FF-MENU-01`) | Clean `#FFFFFF` menu with subtle shadow, hairline divider, leading icons, and `#B73026` `Delete` action | Reference uses Fireflies' internal icon glyph set (`lucide-react` icons are visually close equivalents). |
| `components-filter-popover.png` vs `notebook_12.png` (`FF-FILTER-01`) | Two-pane popover (`Participants` / `Date Range` on `#FCFCFD` rail + `Clear All Filters` footer; participant search + checkboxes on right) | Remaining difference: reference includes blur-redacted email sublines under participant names (`email` optional in Phase 11+ library data). |
| `components-tooltip-open.png` vs `search_07.png` (`FF-PLAYER-01`) | Circular `#623AE6` Play control (`38px`) with crisp `#FFFFFF` `[Play  Space]` tooltip pill above it | Timing remains calibrated (`200ms` delay + `120ms` reveal) rather than DevTools-verified. |
| `components-tabs-selected.png` vs `notepad_03.png` & `notepad_04.png` | Underline `Transcript \| Details` (`#6938EF` active underline) and segmented `Notes \| Chapters` pill switch | Switched segmented active pill from vague shadow to crisp `1px` `--ff-border` white pill matching `notepad_04.png`. |
| `AvatarGroup` vs `notebook_15.png` / `notepad_03.png` | Square `#5C6BC0` `36px` meeting avatar & overlapping `24px` circular speaker stack | Reduced `sm` circle initials from `11px` to `10px` (`avatar.tsx`) so two-letter initials have clean inner padding inside `24px` circles. |

> **Fidelity Boundary:** Comparisons reflect visual alignment against static 2025/2026 Fireflies documentation screenshots (`guide.fireflies.ai`) without access to Fireflies' live authenticated DOM or exact CSS source. Exact pixel parity with uncaptured states (such as Fireflies' internal loading/empty states adapted for `Skeleton`, `EmptyState`, and `ErrorState`) is not claimed.

---

## 5. Browser Verification & Production Guard

- **Preview URL (dev-only):** `/dev/components` (returns HTTP `404` under `NODE_ENV === "production"` via Next.js `notFound()`).
- **Playwright Suite:** `frontend/tests/e2e/shared-components.spec.ts` covers `1920x1080` and `1440x900` overflow/Inter checks, disabled buttons, search clear, checkboxes, filter chips, tooltip hover + Escape, dropdown ArrowDown + Escape, popover outside-click dismissal, modal focus containment + restoration, drawer open/close, underline + segmented tabs, toast open/close, `prefers-reduced-motion`, and zero console errors.

---

## 6. Integration Guidance for Phases 11–19

- **Phase 11 (Workspace Shell):** Build `AppShell`, `WorkspaceSidebar`, `TopNavigation`, `CaptureMenu`, and `ProfileMenu` directly using `Button`, `IconButton`, `SearchInput`, `DropdownMenu`, `Avatar`, `Badge`, `Tooltip`, and mobile `Drawer`.
- **Phase 12–13 (Meetings Library & Modals):** Use `MeetingRowSkeleton`, `EmptyState`, `ErrorState`, `FilterChip`, `Popover` (two-pane `Filters`), `DropdownMenu` (`...` actions), `ConfirmDialog` (`Delete Meeting`), and `Dialog` (`Create`/`Import`/`Edit`).
- **Phase 14–18 (Meeting Notepad, Transcript, Intelligence, Tasks & Player):** Use `Tabs` (`Notes | Chapters`, `Transcript | Details`), `Badge` (`topic`), `Checkbox` (`strikeWhenChecked`), `Drawer` (`modal={false}` tool panel), `Tooltip` (player controls), and `notify` for persisted API responses (`onSuccess`/`onError`).

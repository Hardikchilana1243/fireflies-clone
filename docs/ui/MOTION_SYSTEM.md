# Fireflies.ai Clone — Motion System, Font Fidelity & Browser Verification (Phase 10C)

This document specifies the centralized motion system, empirical GIF reference measurements, offline-safe local Inter variable font loading, Playwright browser verification workflow, and the visual acceptance gate enforced across Phase 10D+ screen implementation phases.

---

## 1. Local Inter Variable Font Strategy

- **Package:** `@fontsource-variable/inter` (`"Inter Variable"`) bundled locally in `frontend/node_modules/@fontsource-variable/inter`.
- **License:** SIL Open Font License 1.1 (`Copyright 2016 The Inter Project Authors`, retained at `frontend/node_modules/@fontsource-variable/inter/LICENSE`).
- **Integration:**
  - Imported directly in `frontend/src/app/layout.tsx` (`import "@fontsource-variable/inter";`) — zero Google Fonts CDN runtime requests and zero build-time remote font fetches.
  - Declared as `--ff-font-sans: "Inter Variable", "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;` in `frontend/src/styles/tokens.css`.
- **Browser Font Verification:**
  - Verified in Desktop Chromium via `document.fonts.check('14px "Inter Variable"') === true` and `document.fonts` loaded `FontFace` entries showing `"Inter Variable"` (`status === "loaded"`), together with `getComputedStyle(document.body).fontFamily` containing `"Inter Variable"`.

---

## 2. Empirical GIF Timing Measurements vs. Calibrated Tokens

All eight Phase 10A official Fireflies screen-recording `.gif` references run at **20 FPS** (`50ms/frame`) as measured with Chromium WebCodecs `ImageDecoder`:

| Reference Asset | Total Duration / Frames | Observed UI Transition Window | Frame Span | Target Class |
| --- | --- | --- | --- | --- |
| `notebook_03.gif` | `19,350 ms` (`387` frames) | Workspace scroll & panel reveal | `1–2` frames (`50–100 ms`), scroll ~`250 ms` | Panel navigation & scroll |
| `notebook_07.gif` | `23,200 ms` (`463` frames) | Local search & live title filtering | `1` frame (`50 ms`) | Input expand & live filter |
| `notebook_16.gif` | `24,550 ms` (`488` frames) | Right `Details >` drawer open/close | `1–2` frames (`50–100 ms`) | Right details drawer |
| `notebook_22.gif` | `14,450 ms` (`288` frames) | Ellipsis menu & rename dialog | `2–3` frames (`100–150 ms`) | Menus & modal dialogs |
| `notebook_23.gif` | `9,050 ms` (`181` frames) | Delete confirmation modal & list reflow | `3` frames open (`150 ms`), `5` frames close (`250 ms`) | Confirmation modals |
| `notepad_02.gif` | `4,950 ms` (`99` frames) | Library-to-Notepad view switch & menu | `5` frames (`250 ms`), menu `1` frame (`50 ms`) | View switch & dropdowns |
| `summaries_16.gif` | `21,950 ms` (`439` frames) | Summary dropdown menu & modal confirm | `1–2` frames menu (`50–100 ms`), `2–3` frames modal | Dropdown & summary modals |
| `summaries_17.gif` | `11,100 ms` (`222` frames) | Settings tab switches & list scroll | `1` frame (`50 ms`), scroll `250–450 ms` | Tab switch & scrolling |

> **Honesty Boundary:** Because official Fireflies KB GIFs capture at `50 ms` resolution without direct DevTools stylesheet access, individual CSS `transition-duration` and `cubic-bezier(...)` parameters cannot be extracted directly from the recordings. All durations (`120 ms–250 ms`) and easing curves below are calibrated estimates matching the observed `1–5` frame (`50–250 ms`) settling window without spring bounce or decorative motion.

---

## 3. Centralized Motion Tokens (`frontend/src/styles/tokens.css`)

| Token | Value | Purpose |
| --- | --- | --- |
| `--ff-duration-instant` | `0ms` | Instant playback sync updates & reduced-motion resets |
| `--ff-duration-fast` | `120ms` | Button hover, checkbox toggle, search clear fade, overlay exits |
| `--ff-duration-normal` | `150ms` | Dropdown menus, modal entrance, search expand, active transcript highlight |
| `--ff-duration-medium` | `200ms` | Sidebar collapse/expand, right details drawer, toast entrance |
| `--ff-duration-slow` | `250ms` | Multi-column panel expand & smooth scroll choreography |
| `--ff-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Restrained control hover and state changes |
| `--ff-ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Decelerated overlay, dialog, drawer, and toast entrance |
| `--ff-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Crisp dismissal fade |
| `--ff-ease-panel` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Smooth sidebar and split-panel width resizing |
| `--ff-tooltip-delay` | `200ms` | Hover delay before tooltip reveal (canceled cleanly on leave) |

---

## 4. Reusable Motion Presets (`frontend/src/styles/motion.css`)

Imported via `frontend/src/app/globals.css`. Every preset obeys explicit property transitions (never `transition: all`):

- **`.ff-motion-control`** — `background-color, border-color, color` (`120ms`, `--ff-ease-standard`).
- **`.ff-motion-menu[data-state="open" | "closed"]`** — `opacity, transform` (`translateY(-4px -> 0)`, `150ms` enter / `120ms` exit, `visibility: hidden` + `pointer-events: none` when closed).
- **`.ff-motion-tooltip[data-state="open" | "closed"]`** — `opacity, transform` with `200ms` hover delay (`--ff-tooltip-delay`) on open and `0ms` on close.
- **`.ff-motion-backdrop[data-state="open" | "closed"]` & `.ff-motion-dialog[data-state="open" | "closed"]`** — Backdrop opacity (`150ms`) paired with subtle modal `translateY(6px -> 0) scale(0.985 -> 1)` without bounce.
- **`.ff-motion-drawer[data-state="open" | "closed"]`** — Horizontal right-edge slide (`translateX(16px -> 0)`, `200ms` enter / `150ms` exit).
- **`.ff-motion-sidebar[data-state="expanded" | "collapsed"]` & `.ff-motion-sidebar-label`** — Width transition (`200ms`, `--ff-ease-panel`) with label fade (`120ms`).
- **`.ff-motion-search` & `.ff-motion-search-clear[data-state="open" | "closed"]`** — Width, border, fill, and clear icon opacity transitions.
- **`.ff-motion-checkbox`** — Completion state tint (`120ms`) without layout shift.
- **`.ff-motion-transcript-row` & `.ff-scroll-smooth`** — Restrained active-turn background/border/ink transitions (`150ms`) and smooth transcript scrolling; **media progress bars intentionally exclude CSS width transitions** so seeking stays instantaneous.
- **`.ff-motion-toast[data-state="open" | "closed"]`** — Subtle upward toast settle (`translateY(8px -> 0)`, `200ms` enter / `120ms` exit).

### Accessibility & Reduced Motion

- `@media (prefers-reduced-motion: reduce)` reduces transition durations to `0.01ms` (`transition-delay: 0ms`) across all `.ff-motion-*` classes and forces `.ff-scroll-smooth { scroll-behavior: auto; }` while keeping all modals, menus, drawers, and toggles fully operational.
- `frontend/src/styles/typography.css` rules sit inside `@layer components` so Tailwind color utilities (such as `.text-ff-active-line` `#C11574` on active transcript rows) cleanly override default text colors.

---

## 5. Internal Previews & Playwright Verification

- **Internal Preview Routes:** `/dev/design-system` (Phase 10B) and `/dev/motion` (Phase 10C) both call Next.js `notFound()` when `NODE_ENV === "production"`.
- **Playwright Config:** `frontend/playwright.config.ts` targets Desktop Chrome (`1440x900`), boots/reuses Next.js on `http://127.0.0.1:3000`, retains screenshots/traces/videos on failure, and ignores generated reports in `eslint.config.mjs` and `.gitignore`.
- **Suite (`frontend/tests/e2e/design-and-motion.spec.ts`):**
  1. Verifies `"Inter Variable"` loads cleanly (`document.fonts.check` + loaded `FontFaceSet`), computes expected typography/color tokens, and shows zero horizontal overflow at `1920x1080` and `1440x900` with zero console errors.
  2. Verifies zero `transition: all` rules and exercises dropdown open/Escape, tooltip hover, modal open/cancel, sidebar collapse/expand, right details drawer open/close, search expand/clear, active transcript turn `#C11574` highlight switch, and toast open/dismiss with zero console errors.
  3. Verifies `prefers-reduced-motion: reduce` flattens transition durations (`<= 0.001s`) and forces `scrollBehavior === "auto"` while keeping modals interactive.
- **Run Command (inside `frontend/`):** `npm run test:e2e` (optionally set `FF_VERIFY_SCREENSHOT_DIR=/abs/path` to save verification screenshots outside the Git repo).

---

## 6. Permanent Visual Acceptance Gate (Enforced for Phase 10D+)

Every UI phase starting in **Phase 10D** must pass all eight checks before completion:

1. **Zero Console/Hydration Errors:** Every new/modified route renders with `0` React hydration mismatches and `0` console/page errors.
2. **Real Font Fidelity:** `document.fonts.check('14px "Inter Variable"')` returns `true` and rendered typography matches compact Fireflies scale (`14px` body, `20px` page title, `22px` notepad title).
3. **Zero Horizontal Overflow:** Verified at both `1920x1080` and `1440x900` desktop viewports (plus responsive narrow widths where supported).
4. **Restrained Motion Compliance:** Only explicit properties transition (`120–250ms`), overlays support `data-state` + Escape/outside dismissal, media seek bars never lag behind CSS transitions, and `prefers-reduced-motion: reduce` works.
5. **Screenshot Inspection:** Real Playwright screenshots (saved strictly outside Git tracking) are visually inspected and compared directly against the corresponding Phase 10A reference asset (`notebook_*.png`, `notepad_*.png`, `summaries_*.png`).
6. **Clean Token Usage:** Uses centralized `--ff-*` tokens and `.ff-motion-*` presets instead of ad-hoc hex colors, bounce curves, glassmorphism, or decorative gradients.
7. **Interactive & Keyboard Accessibility:** Modals, dropdowns, drawers, checkboxes, timestamps, and search inputs work by pointer and keyboard (`Enter`, `Space`, `Escape`) with visible `:focus-visible` outlines.
8. **Production Gate Clean:** `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:e2e` pass, with dev-only `/dev/*` routes returning `404` under `next start`.

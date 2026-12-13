# Phase 19A & 19B — Landing Page & Demo Onboarding Implementation

## Phase 19A — Fireflies-Inspired Landing Page

The root route (`/`) renders an original, responsive SaaS landing experience grounded in live desktop (`1440×900`) and mobile (`390×844`) captures of `https://fireflies.ai/` stored outside Git.

- **Announcement Strip**: Full-width `#6E3FF3` banner with status badge, direct workspace shortcut (`/meetings`), and functional dismissal.
- **Sticky Adaptive Header + 4-Column MegaMenu**: Transparent white-on-twilight navigation over the hero transitioning on scroll to `bg-white/95`; interactive `Product`, `Solutions`, `Integration`, and `Resources` 4-column dark mega-menus with `Escape`/outside-click dismissal; accessible mobile drawer toggle below `1024px`. Landing `Login` links to `/login` and `Get Started` links to `/signup`, while Hero and Final CTA keep prominent **Open Demo Workspace** (`/meetings`) links bypassing onboarding.
- **Hero + Rotating Word + Original Mascot**: Centered `"Meet Fred"` paired with an original vector `FredMascot` badge, `"Your AI Teammate For [Meetings / Transcripts / Summaries / Tasks]"` vertical blur/fade cycler (`prefers-reduced-motion` static fallback), dual CTAs, and atmospheric twilight horizon SVG silhouettes.
- **Interactive Product Showcase & Sections**: 4-tab preview (`Meetings Library`, `Transcript & Sync`, `Summary & Chapters`, `Action Items`), two-column interactive feature cards, workflow pillars, carousel, truthful format/placeholder grid, emerald-glow relational persistence band, accessible FAQ accordion, final gradient CTA, and 5-column black footer with discreet educational disclosure.

## Phase 19B — Demo Login, Signup & Onboarding Flows

Grounded in isolated desktop (`1440×900`) and mobile (`390×844`) captures of the signed-out `https://app.fireflies.ai/login` screen stored outside Git (`/login` `#151618` split card, dark icon tile, radial violet preview card, bottom security row, and single-column responsive mobile layout):

- **Routes & Modules**:
  - `frontend/src/app/login/page.tsx` -> `LoginPage` (`frontend/src/features/auth/login-page.tsx`)
  - `frontend/src/app/signup/page.tsx` -> `SignupPage` (`frontend/src/features/auth/signup-page.tsx`)
  - `frontend/src/features/auth/demo-auth-shell.tsx` + scoped `frontend/src/features/auth/auth.css` (`.ff-auth-root`, isolated from workspace Dark/Light/System tokens).
- **Truthful Mocked Authentication**:
  - Reuses fictional `DEFAULT_WORKSPACE_USER` (`Alex Morgan`, `alex.morgan@fireflies-demo.local`) without backend user tables, JWTs, password inputs, or credential collection.
  - External OAuth buttons (`Continue with Google`, `Continue with Microsoft`) render explicitly disabled (`aria-disabled="true"`) with clear `Unavailable` badges.
  - Primary actions (`Continue with Demo Account`, `Create Demo Workspace`, and `Open Demo Workspace directly`) route straight into `/meetings` without auth gates.
- **Non-Sensitive Demo Preference & Exit Flow**:
  - `frontend/src/lib/demo-session.ts` tracks only a local UI preference (`ff_demo_session_mode`: `"active"` | `"exited"`) and never blocks direct access to `/meetings`, `/meetings/[meetingId]`, `/tasks`, `/home`, or `/settings`.
  - `ProfileMenu` (`Return to Homepage` and `Exit Demo Session`) navigates to `/` or `/login` cleanly without deleting or resetting any SQLite data.

## Verification Summary

- `npm run lint`, `npm run typecheck`, and `npm run build` (`19/19` routes) passing cleanly.
- `frontend/tests/e2e/landing.spec.ts` (`3` tests) and `frontend/tests/e2e/auth-onboarding.spec.ts` (`2` tests) verified alongside all existing Playwright tests (`31/31` Playwright E2E tests passing cleanly).

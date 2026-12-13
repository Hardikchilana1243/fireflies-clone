# Fireflies.ai Clone — Database-Backed Meetings Library (Phase 12)

Documents the typed API client, TanStack Query integration, backward-compatible backend `source` filtering, Fireflies Notebook meeting row UI, chronological date grouping, contextual actions, right `Details >` drawer, and visual verification completed in Phase 12.

---

## 1. Typed API Client & TanStack Query

- **`frontend/src/lib/api/`:**
  - `types.ts`: Strict TypeScript interfaces matching Pydantic schemas in `docs/FRONTEND_API_CONTRACT.md` (`MeetingListItem`, `MeetingListResponse`, `MeetingDetail`, `Participant`, `TranscriptSegment`, `MeetingSummary`, `ActionItem`, `MeetingChapter`, `KeyTopic`, `MeetingsListParams`, `ApiValidationIssue`, `ApiErrorResponse`).
  - `errors.ts`: `ApiClientError` (`status`, `isNetworkError`, `details`), `parseApiErrorResponse`, and `getUserFriendlyErrorMessage`.
  - `client.ts`: `apiRequest<T>()` using `API_BASE_URL` (`NEXT_PUBLIC_API_BASE_URL`), `URLSearchParams`, JSON serialization, boundary-safe `FormData` support, `204 No Content` handling, `AbortSignal`, and clean network error wrapping.
  - `meetings.ts`: `listMeetings`, `getMeetingDetail`, and `meetingQueryKeys` (`meetings.list(filters)`, `meetings.detail(meetingId)`).
- **`frontend/src/components/providers/query-provider.tsx`:**
  - Mounted once inside `RootLayout` (`frontend/src/app/layout.tsx`) with `staleTime: 30_000`, `refetchOnWindowFocus: false`, and zero retries on `4xx` responses.

---

## 2. Backend `source` Filter Enhancement (Task 12)

- Added optional `source: MeetingSource | None = None` (`Literal["seeded", "manual", "uploaded"]`) to `GET /api/v1/meetings` (`backend/app/api/v1/meetings.py`) and `meeting_service.list_meetings` (`backend/app/services/meeting_service.py`), applied before `COUNT(*)` and pagination.
- Verified with `test_source_filter_and_combined_queries_before_pagination` in `backend/tests/test_meetings_api.py` (`114/114` backend tests passing, `alembic check` clean) so `/meetings?source=uploaded` and `/meetings?source=manual` filter accurately on the server rather than slicing one client page.

---

## 3. Meetings Library Components (`frontend/src/features/meetings/`)

- **`format-meeting.ts`:**
  - **Timezone Policy:** Groups and formats `meeting_date` deterministically in **UTC** (`timeZone: "UTC"`), aligning 1:1 with backend `date_from`/`date_to` UTC calendar-day filters and avoiding browser-timezone drift (`Fri, Dec 11`, `Dec 11 · 4:30 PM`, `5 min`, `0 min`, `< 1 min`, `1 hr 15 min`).
  - `groupMeetingsByDate`: groups meetings by `YYYY-MM-DD` UTC key while preserving backend recency order without duplicate section headers.
- **`meetings-library.tsx` & `meeting-date-group.tsx`:**
  - Connects `/meetings` to live `GET /api/v1/meetings` (`useMeetingsList` with `keepPreviousData`), renders date sections, empty states (unfiltered empty DB vs active filter miss), `ErrorState` with working `Retry`, loading skeletons (`MeetingsLoadingState`), and multi-page pagination controls.
- **`meeting-row.tsx`, `meeting-row-actions.tsx`, `meeting-source-icon.tsx`:**
  - `76px` bordered white row card (`--ff-meeting-row-min-height`) with `36px` square initial avatar swapping smoothly to selection `Checkbox` on hover/focus/select, full meeting title link, truthful `source` icon (`Monitor` seeded / `FileText` manual / `Upload` uploaded), formatted date/time/duration/participant count, overlapping `24px` speaker `AvatarGroup` with individual role tooltips, and hover/focus-revealed `[...]` dropdown + `[Details >]` button.
  - Ellipsis menu includes `Open meeting`, `Meeting details`, and explicitly disabled `Rename / Edit (Phase 18)` + destructive `Delete (Phase 18)` entries.
- **`meeting-details-drawer.tsx`:**
  - Opens right-side `360px` modal `Drawer` immediately using row metadata while lazy-loading `GET /api/v1/meetings/{id}` (`useMeetingDetail`) for full summary overview, transcript/action-item/chapter counts, and participant roles/emails without fetching transcripts for all rows upfront.

---

## 4. Visual Comparison Findings & Fixes

- **Side-by-Side Comparison (`comparison-side-by-side.png`):**
  - Compared rendered `library-1440x900.png` directly against `notebook_15.png`: collapsed `56px` rail + `260px` contextual drawer + `56px` topbar, toolbar proportions, chronological date section headings, `76px` bordered cards, `36px` avatar-to-checkbox swap, overlapping `24px` participant circles, and hover-revealed `[...] [Details >]` align cleanly.
- **Corrections Applied:**
  - Shortened disabled Capture placeholder label (`Live Browser Recording (Placeholder)` -> `Live Recording (Placeholder)`) so Phase 11 Capture menu items render cleanly without ellipsis truncation.
  - Wrapped `items` fallback in `React.useMemo` (`meetings-library.tsx`) for clean `eslint` `react-hooks/exhaustive-deps` compliance.
- **Remaining Visual Differences:**
  - Cards show `participantCountLabel` + overlapping avatar circles rather than a single host name because our backend schema stores `participants[]` without a dedicated `host` column; rows do not display a `# Channel` subtitle line because channels are permitted placeholders; full search bar expansion and two-pane Filters popover interactions belong to Phase 13.

---

## 5. Phase 13 Complete Search, Filters, Sorting & URL Synchronization

- **Backend Query Contract & Participant Directory (`GET /api/v1/meetings`, `GET /api/v1/meetings/participants`):**
  - Supports `search`, `participant`, `source`, `date_from`, `date_to`, `sort`, `page`, and `page_size` evaluated before `COUNT(*)` and `OFFSET`/`LIMIT` pagination.
  - Dedicated `GET /api/v1/meetings/participants?search=&limit=100` endpoint returns all distinct speakers normalized by `name.strip().lower()` across the entire SQLite dataset (`meeting_count`, optional `email`, `avatar_color`, `role`) so filter options are independent of current page slices.
- **Global Search Overlay & Debounced Local Search:**
  - `GlobalSearchTriggerAndOverlay` (`frontend/src/components/workspace/global-search-overlay.tsx`) works across every workspace route via topbar click or `Ctrl+K`/`Cmd+K`, fetches live debounced title matches, supports keyboard `ArrowDown`/`ArrowUp`/`Enter` direct navigation to `/meetings/[id]`, `Escape`/backdrop dismissal, focus restoration, and clear loading/error/empty states while truthfully scoping results to meeting titles.
  - Local toolbar search debounces typing (`300ms` via `router.replace`) and supports `Enter` / clear while preserving unrelated filters and resetting pagination.
- **Two-Pane Filters Popover & UTC Date Semantics:**
  - **Participants:** Truthful single-select radio indicator querying `?participant=<name>` against the database.
  - **Date Range:** `Any Time`, `Today`, `Last 7 Days`, `Last 14 Days`, `Last 30 Days`, and `Custom Date Range` computed cleanly in **UTC calendar dates** (`YYYY-MM-DD`, aligning with `format-meeting.ts`), rejecting `date_from > date_to` inline and recovering cleanly if entered directly in the URL.
  - **Captured From & Unavailable Filters:** Supports persisted `?source=` (`uploaded`, `manual`, `seeded`), preserves contextual `scope=uploads` across `Clear All Filters`, and marks `Hosted by`, `Duration`, and `Privacy` explicitly `Unavailable` without affecting query results.
- **URL Synchronization & Safeguards:**
  - Syncs `search`, `participant`, `source`, `scope`, `tab`, `date_from`, `date_to`, `sort=newest|oldest`, and `page` safely via Next.js `useSearchParams`; handles invalid params cleanly and provides instant `"Return to Page 1"` recovery if an out-of-range page is requested.

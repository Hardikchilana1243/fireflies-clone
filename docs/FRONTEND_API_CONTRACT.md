# Frontend API Integration Contract

This contract defines the verified REST API shapes, TypeScript interfaces, playback synchronization rules, and client state invalidation patterns derived from the Phase 9 FastAPI backend.

---

## 1. Configuration & Transport

- **Environment Variable:** `NEXT_PUBLIC_API_BASE_URL` (read centrally in `frontend/src/lib/constants.ts` via `API_BASE_URL`).
- **Default Development Backend URL:** `http://localhost:8000/api/v1`.
- **CORS Policy:** The backend configures `CORSMiddleware` from `CORS_ORIGINS` (defaulting to `["http://localhost:3000", "http://127.0.0.1:3000"]`), disallows wildcard `*`, sets `allow_credentials=false`, and allows `GET`, `POST`, `PATCH`, `DELETE`, and `OPTIONS` with headers `Accept`, `Authorization`, `Content-Type`, `Origin`, and `X-Requested-With`. Allowed origins receive `Access-Control-Allow-Origin` on both normal responses and `413` body-limit responses.
- **Content Types:**
  - Send `Content-Type: application/json` for JSON endpoints.
  - Send `multipart/form-data` (browser `FormData`, do **not** manually set the boundary header) for `POST /meetings/import/file`.
  - Expect `204 No Content` with an empty body on all `DELETE` endpoints.
- **Untrusted Content Rendering:** Transcript segments, summaries, Markdown notes, topics, chapters, and action item descriptions are user/imported strings. The frontend **must** render plain text as React text nodes and sanitize any Markdown rendering without executing raw HTML or scripts.
- **Demo Environment Assumption:** This workspace assumes a single default logged-in user (no authentication tokens) and is intended as a demonstration workspace rather than a multi-tenant confidential store.

---

## 2. TypeScript Data Contracts

All timestamps in payloads are UTC ISO-8601 strings (`created_at`, `updated_at`, `meeting_date`, `completed_at`). Due dates (`due_date`) are ISO calendar date strings (`YYYY-MM-DD`). Media playback positions (`start_ms`, `end_ms`) are **integer milliseconds**.

```ts
export type MediaType = "audio" | "video";
export type MeetingSource = "seeded" | "manual" | "uploaded";
export type SummarySource = "seeded" | "mocked" | "heuristic" | "manual";
export type MeetingSort = "newest" | "oldest";
export type ActionItemStatusFilter = "all" | "pending" | "completed";

export interface ParticipantBrief {
  id: number;
  name: string;
  role: string | null;
  avatar_color: string | null;
}

export interface Participant {
  id: number;
  meeting_id: number;
  name: string;
  email: string | null;
  role: string | null;
  avatar_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: number;
  participant_id: number;
  speaker: ParticipantBrief;
  start_ms: number;
  end_ms: number;
  text: string;
  created_at: string;
  updated_at: string;
}

export interface MeetingSummary {
  id: number;
  meeting_id: number;
  overview: string;
  notes: string;
  source: SummarySource;
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  id: number;
  meeting_id: number;
  assignee_id: number | null;
  assignee: ParticipantBrief | null;
  description: string;
  is_completed: boolean;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingChapter {
  id: number;
  meeting_id: number;
  title: string;
  description: string | null;
  start_ms: number;
  end_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface KeyTopic {
  id: number;
  meeting_id: number;
  name: string;
  description: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface MeetingListItem {
  id: number;
  title: string;
  description: string | null;
  meeting_date: string;
  duration_seconds: number;
  media_url: string | null;
  media_type: MediaType | null;
  source: MeetingSource;
  participants: Participant[];
  created_at: string;
  updated_at: string;
}

export interface MeetingListResponse {
  items: MeetingListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MeetingDetail {
  id: number;
  title: string;
  description: string | null;
  meeting_date: string;
  duration_seconds: number;
  media_url: string | null;
  media_type: MediaType | null;
  source: MeetingSource;
  participants: Participant[];
  transcript_segments: TranscriptSegment[];
  summary: MeetingSummary | null;
  action_items: ActionItem[];
  chapters: MeetingChapter[];
  key_topics: KeyTopic[];
  created_at: string;
  updated_at: string;
}

export interface ParticipantDirectoryItem {
  name: string;
  email: string | null;
  role: string | null;
  avatar_color: string | null;
  meeting_count: number;
}

export interface ParticipantDirectoryResponse {
  items: ParticipantDirectoryItem[];
  total: number;
}

export interface MeetingsListParams {
  search?: string;
  participant?: string;
  topic?: string;
  source?: MeetingSource;
  date_from?: string;
  date_to?: string;
  sort?: MeetingSort;
  page?: number;
  page_size?: number;
}

export interface TopicDirectoryItem {
  topic: string;
  meeting_count: number;
}

export interface TopicDirectoryResponse {
  items: TopicDirectoryItem[];
  total: number;
}

export interface GlobalSearchTranscriptSnippet {
  segment_id: number;
  start_ms: number;
  end_ms: number;
  speaker_name: string | null;
  text: string;
}

export interface GlobalSearchResultItem {
  id: number;
  title: string;
  meeting_date: string;
  duration_seconds: number;
  source: MeetingSource;
  title_match: boolean;
  transcript_match_count: number;
  snippets: GlobalSearchTranscriptSnippet[];
  participants: ParticipantBrief[];
}

export interface GlobalSearchResponse {
  query: string;
  items: GlobalSearchResultItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiValidationIssue {
  type?: string;
  loc: Array<string | number>;
  msg: string;
}

export interface ApiErrorResponse {
  detail: string | ApiValidationIssue[];
}
```

### Phase 13–20 Discovery & Global Search Semantics

- **`GET /api/v1/meetings/participants?search=&limit=100`:** Returns `ParticipantDirectoryResponse` deduplicated across the entire SQLite `participants` table by normalized lowercase display name (`name.strip().lower()`), ordered alphabetically.
- **`GET /api/v1/meetings/topics?search=&limit=100`:** Returns `TopicDirectoryResponse` normalized across `key_topics.name`, ordered by meeting count descending then alphabetically, backing the searchable `Topics` facet inside `FiltersPopover` (`GET /api/v1/meetings?topic=...` applied before pagination).
- **`GET /api/v1/meetings/search?q=&page=1&page_size=10`:** Case-insensitive literal keyword/phrase search (escaping `\`, `%`, `_`) across both `meetings.title` and `transcript_segments.text`, returning deduplicated meetings with up to 3 timestamped speaker snippets per meeting. Selecting a snippet navigates to `/meetings/{id}?t={start_ms}&q={q}`, seeking the single `useMeetingPlayback` controller and initializing within-meeting `TranscriptPanel` search.
- **Local Library Title Search (`MeetingsLibrary`):** Continues filtering `meetings.title` via `GET /api/v1/meetings?search=...`.
- **Date Range & Timezone Semantics:** `date_from` and `date_to` use inclusive **UTC calendar days** (`YYYY-MM-DD`, matching `format-meeting.ts` UTC date-group headings). `date_from > date_to` is rejected before API dispatch in UI and returns `422 Unprocessable Content` on the API.
- **Unsupported Filters:** `Hosted by`, `Duration`, and `Privacy` remain explicitly marked `Unavailable` in the single-user workspace schema and never alter query results.
- **URL Synchronization:** `/meetings` reads/writes `search`, `participant`, `source`, `scope`, `tab`, `date_from`, `date_to`, `sort`, and `page` via URL search params (`router.replace` for debounced typing, `router.push` for filter/sort/page transitions), resetting `page` to `1` whenever filters or sort change.
```

---

## 3. API Integration Examples (`fetch` against `API_BASE_URL`)

### Meeting Listing, Search, Filters & Pagination
`GET /api/v1/meetings?search=...&participant=...&source=seeded|manual|uploaded&date_from=YYYY-MM-DD&date_to=YYYY-MM-DD&sort=newest|oldest&page=1&page_size=20`

```ts
const params = new URLSearchParams({
  search: "Roadmap",
  participant: "Alex",
  source: "uploaded", // Optional MeetingSource filter ("seeded" | "manual" | "uploaded")
  date_from: "2026-12-01",
  date_to: "2026-12-12", // Inclusive UTC calendar day
  sort: "newest",
  page: "1",
  page_size: "20",
});
const res = await fetch(`${API_BASE_URL}/meetings?${params.toString()}`);
const data: MeetingListResponse = await res.json();
```

### Meeting Detail
`GET /api/v1/meetings/{meetingId}`

```ts
const res = await fetch(`${API_BASE_URL}/meetings/${meetingId}`);
const detail: MeetingDetail = await res.json();
```

### Metadata & Participant Editing (`PATCH`)
`PATCH /api/v1/meetings/{meetingId}` — Omitted fields stay untouched. When `participants` is supplied, objects with `id` update in place, objects without `id` create new participants, and omitted participants are removed (blocked with `409` if referenced by transcript segments; task-only assignees are automatically unassigned to `null`).

```ts
await fetch(`${API_BASE_URL}/meetings/${meetingId}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: "Updated Meeting Title",
    description: null,
    participants: [
      { id: 1, name: "Alex Morgan", role: "Engineering Lead" },
      { name: "New Attendee", role: "PM", avatar_color: "#6366f1" },
    ],
  }),
});
```

### Pasted Transcript Import
`POST /api/v1/meetings/import/text` — Creates meeting, extracts participants, parses segments, computes duration, and generates heuristic summary/topics/chapters/tasks atomically (`201 Created`). Subject to 200,000-char limit and 3 MB ASGI request-body limit (`413`).

```ts
await fetch(`${API_BASE_URL}/meetings/import/text`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: "Product Sync",
    description: "Weekly planning call",
    meeting_date: new Date().toISOString(),
    transcript_text: "[00:00] Alex: Let's review the release milestones.",
  }),
});
```

### Multipart Transcript File Upload
`POST /api/v1/meetings/import/file` — Accepts `.txt` or `.vtt` UTF-8 files (`<= 2 MB` file size, `<= 3 MB` overall HTTP body; returns `413`, `415`, or `422` on violations).

```ts
const form = new FormData();
form.append("title", "Uploaded Discovery Call");
form.append("meeting_date", new Date().toISOString());
form.append("description", "Optional notes");
form.append("file", selectedFile);

await fetch(`${API_BASE_URL}/meetings/import/file`, {
  method: "POST",
  body: form,
});
```

### Transcript Segment Editing
`PATCH /api/v1/meetings/{meetingId}/transcript/{segmentId}`

```ts
await fetch(`${API_BASE_URL}/meetings/${meetingId}/transcript/${segmentId}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Corrected transcript line.",
    participant_id: 2,
  }),
});
```

### Summary Updates
`PATCH /api/v1/meetings/{meetingId}/summary` — Sets `source = "manual"` and preserves omitted fields.

```ts
await fetch(`${API_BASE_URL}/meetings/${meetingId}/summary`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    overview: "Edited executive overview.",
    notes: "## Key Discussion Points\n- Refined summary bullet.",
  }),
});
```

### Explicit Intelligence Regeneration
`POST /api/v1/meetings/{meetingId}/intelligence/regenerate` — Requires explicit confirmation (`confirm_overwrite: true` when artifacts exist, else `409`). Preserves all existing action items when `include_new_action_items: false`.

```ts
await fetch(`${API_BASE_URL}/meetings/${meetingId}/intelligence/regenerate`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    confirm_overwrite: true,
    include_new_action_items: false,
  }),
});
```

### Action Item Creation, Assignment & Completion
`POST /api/v1/meetings/{meetingId}/action-items` and `PATCH /api/v1/action-items/{actionItemId}`

```ts
// Create
await fetch(`${API_BASE_URL}/meetings/${meetingId}/action-items`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    description: "Share updated prototype",
    assignee_id: 2,
    due_date: "2026-12-20",
  }),
});

// Complete / reopen / unassign
await fetch(`${API_BASE_URL}/action-items/${actionItemId}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ is_completed: true }),
});
```

### Meeting Deletion
`DELETE /api/v1/meetings/{meetingId}` — Returns `204 No Content` and cascade-deletes all owned segments, participants, summary, action items, chapters, and topics.

```ts
await fetch(`${API_BASE_URL}/meetings/${meetingId}`, { method: "DELETE" });
```

---

## 4. Media Playback & Synchronization Contract

- **Canonical Time Units:**
  - `MeetingDetail.duration_seconds` is an integer >= `0` (total meeting duration in seconds; max boundary = `duration_seconds * 1000` ms).
  - `TranscriptSegment.start_ms`, `TranscriptSegment.end_ms`, `MeetingChapter.start_ms`, and `MeetingChapter.end_ms` are integer milliseconds.
  - Convert milliseconds to HTML5 media seconds via `ms / 1000`, and convert `HTMLMediaElement.currentTime` back via `Math.round(currentTime * 1000)`.
- **Media URL & Simulated Fallback:**
  - When `media_url` is non-null (`media_type` is `"audio"` or `"video"`), drive playback using an HTML5 media element.
  - When `media_url` is `null` (default on all seeded meetings and imported transcripts), run a client-side simulated playback clock (`requestAnimationFrame` / interval updating `currentTimeMs` between `0` and `duration_seconds * 1000`) while exposing the exact same play/pause/seek/speed UI controls.
- **Chronological Ordering & Seeking:**
  - `transcript_segments` arrive sorted by `(start_ms ASC, id ASC)`. Active segment matching uses `start_ms <= currentTimeMs < end_ms` (keeping overlapping turns deterministic).
  - `chapters` arrive sorted by `(start_ms ASC, id ASC)`. Clicking a chapter or transcript segment seeks the shared playback state to its `start_ms`.
- **Speaker Attribution:** Render speaker badges and avatars using `segment.speaker.name`, `segment.speaker.role`, and `segment.speaker.avatar_color` (fallback deterministic color if `null` on manual meetings).

---

## 5. Recommended Frontend Query Keys & Cache Invalidation

For React Query (`@tanstack/react-query`) integration:

| Query Key Pattern | Endpoint |
| --- | --- |
| `["meetings", { search, participant, dateFrom, dateTo, sort, page, pageSize }]` | `GET /api/v1/meetings` |
| `["meeting", meetingId]` | `GET /api/v1/meetings/{meetingId}` |
| `["transcript", meetingId, search]` | `GET /api/v1/meetings/{meetingId}/transcript` |
| `["action-items", "feed", { status, source, search, page, page_size }]` | `GET /api/v1/action-items` |
| `["action-items", meetingId, { status, assigneeId }]` | `GET /api/v1/meetings/{meetingId}/action-items` |

### Invalidation Matrix

| Mutation | Queries to Invalidate / Update |
| --- | --- |
| Import text / upload file / create meeting | Invalidate `["meetings"]` and `["action-items", "feed"]`; optionally prime `["meeting", created.id]`. |
| Update meeting metadata / participants (`PATCH /meetings/{id}`) | Invalidate `["meetings"]`, `["meeting", id]`, `["transcript", id]`, `["action-items", id]`, `["action-items", "feed"]`. |
| Delete meeting (`DELETE /meetings/{id}`) | Remove `["meeting", id]`, invalidate `["meetings"]` and `["action-items", "feed"]`, navigate to `/`. |
| Create / edit / delete transcript segment | Invalidate `["meeting", meetingId]` and `["transcript", meetingId]`. |
| Update summary / topics / chapters | Set & invalidate `["meetings", "detail", meetingId]`. |
| Regenerate intelligence | Set & invalidate `["meetings", "detail", meetingId]` (topics, chapters, summary refreshed). |
| Create / edit / complete / delete action item | Set & invalidate `["meetings", "detail", meetingId]`, `["action-items", "meeting", meetingId]`, and `["action-items", "feed"]`. |

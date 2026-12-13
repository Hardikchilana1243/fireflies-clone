# REST API Reference — Fireflies.ai Clone

Base prefix: `/api/v1` (configured via `API_V1_PREFIX`).
Interactive OpenAPI / Swagger UI: `/docs` (JSON schema at `/openapi.json`).

---

## 1. Endpoints Overview

| Method | Path | Summary | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Service health probe | `200 OK` |
| `POST` | `/api/v1/meetings/import/text` | Import meeting from pasted transcript text (`source="manual"`) | `201 Created` |
| `POST` | `/api/v1/meetings/import/file` | Import meeting from uploaded UTF-8 `.txt` / `.vtt` file (`source="uploaded"`) | `201 Created` |
| `GET` | `/api/v1/meetings` | List meetings with search, filters (`participant`, `topic`, `source`, dates), sort, and pagination | `200 OK` |
| `GET` | `/api/v1/meetings/participants` | List distinct participants across persisted meetings | `200 OK` |
| `GET` | `/api/v1/meetings/topics` | List distinct key topics across persisted meetings | `200 OK` |
| `GET` | `/api/v1/meetings/search` | Global search across meeting titles and transcript segments | `200 OK` |
| `GET` | `/api/v1/meetings/{meeting_id}` | Full nested meeting detail workspace payload | `200 OK` |
| `POST` | `/api/v1/meetings` | Create manual meeting metadata and participants | `201 Created` |
| `PATCH` | `/api/v1/meetings/{meeting_id}` | Partially update meeting metadata and participants | `200 OK` |
| `DELETE` | `/api/v1/meetings/{meeting_id}` | Delete meeting and cascade-remove owned content | `204 No Content` |
| `GET` | `/api/v1/meetings/{meeting_id}/transcript` | List chronological transcript segments (with optional literal `search`) | `200 OK` |
| `POST` | `/api/v1/meetings/{meeting_id}/transcript` | Add a transcript segment within meeting duration bounds | `201 Created` |
| `PATCH` | `/api/v1/meetings/{meeting_id}/transcript/{segment_id}` | Partially update segment text, timestamps, or speaker | `200 OK` |
| `DELETE` | `/api/v1/meetings/{meeting_id}/transcript/{segment_id}` | Delete one transcript segment | `204 No Content` |
| `GET` | `/api/v1/meetings/{meeting_id}/summary` | Get persisted meeting summary (or `null` if none) | `200 OK` |
| `PATCH` | `/api/v1/meetings/{meeting_id}/summary` | Edit or create meeting summary (`source="manual"`) | `200 OK` |
| `GET` | `/api/v1/meetings/{meeting_id}/topics` | List key topics ordered by `position, id` | `200 OK` |
| `POST` | `/api/v1/meetings/{meeting_id}/topics` | Add unique key topic to a meeting | `201 Created` |
| `PATCH` | `/api/v1/meetings/{meeting_id}/topics/{topic_id}` | Update key topic name, description, or position | `200 OK` |
| `DELETE` | `/api/v1/meetings/{meeting_id}/topics/{topic_id}` | Delete key topic | `204 No Content` |
| `GET` | `/api/v1/meetings/{meeting_id}/chapters` | List chapters ordered chronologically (`start_ms, id`) | `200 OK` |
| `POST` | `/api/v1/meetings/{meeting_id}/chapters` | Add timestamped chapter within meeting duration | `201 Created` |
| `PATCH` | `/api/v1/meetings/{meeting_id}/chapters/{chapter_id}` | Update chapter title, description, or bounds | `200 OK` |
| `DELETE` | `/api/v1/meetings/{meeting_id}/chapters/{chapter_id}` | Delete chapter | `204 No Content` |
| `POST` | `/api/v1/meetings/{meeting_id}/intelligence/regenerate` | Regenerate summary, topics, and chapters (`confirm_overwrite`) | `200 OK` |
| `GET` | `/api/v1/action-items` | List paginated action items across all meetings (`status`, `source`, `search`) | `200 OK` |
| `GET` | `/api/v1/meetings/{meeting_id}/action-items` | List meeting action items (`status`, `assignee_id` filters) | `200 OK` |
| `POST` | `/api/v1/meetings/{meeting_id}/action-items` | Create an action item in a meeting | `201 Created` |
| `GET` | `/api/v1/action-items/{action_item_id}` | Retrieve a single action item with assignee info | `200 OK` |
| `PATCH` | `/api/v1/action-items/{action_item_id}` | Edit, assign, complete, or reopen an action item | `200 OK` |
| `DELETE` | `/api/v1/action-items/{action_item_id}` | Delete an action item | `204 No Content` |

---

## 2. Health Check

### `GET /api/v1/health`
Returns `{"status": "ok"}`.

---

## 3. List Meetings

### `GET /api/v1/meetings`

#### Query Parameters
| Parameter | Type | Default | Constraints / Semantics |
| --- | --- | --- | --- |
| `search` | `string` | `null` | Case-insensitive partial match against `meetings.title` (SQL LIKE wildcards `%`, `_`, `\` are escaped and matched literally). |
| `participant` | `string` | `null` | Case-insensitive partial match against `participants.name` via an `EXISTS` subquery (no duplicate rows). |
| `topic` | `string` | `null` | Case-insensitive partial match against `key_topics.name` via an `EXISTS` subquery (applied before pagination). |
| `source` | `seeded \| manual \| uploaded` | `null` | Optional exact filter on meeting creation source (`seeded`, `manual`, or `uploaded`). |
| `date_from` | `date` (`YYYY-MM-DD`) | `null` | Inclusive lower bound at `00:00:00Z` on the selected UTC calendar date. |
| `date_to` | `date` (`YYYY-MM-DD`) | `null` | Inclusive of the entire UTC calendar day via exclusive upper bound `< (date_to + 1 day) 00:00:00Z`. Rejects `date_from > date_to` (`422`). |
| `sort` | `newest \| oldest` | `newest` | Sorts by `meeting_date` with deterministic `id` tie-breaker (`desc` for `newest`, `asc` for `oldest`). |
| `page` | `integer` | `1` | Must be `>= 1`. |
| `page_size` | `integer` | `20` | Must be between `1` and `100`. |

#### Response Example (`200 OK`)
```json
{
  "items": [
    {
      "id": 1,
      "title": "Engineering Weekly Standup",
      "description": "Weekly engineering sync covering SQLite foreign key integrity...",
      "meeting_date": "2026-12-11T16:30:00Z",
      "duration_seconds": 289,
      "media_url": null,
      "media_type": null,
      "source": "seeded",
      "participants": [
        {
          "id": 1,
          "meeting_id": 1,
          "name": "Alex Morgan",
          "email": "alex.morgan@northstarworks.example.com",
          "role": "Engineering Lead",
          "avatar_color": "#6366f1",
          "created_at": "2026-12-12T16:33:00Z",
          "updated_at": "2026-12-12T16:33:00Z"
        }
      ],
      "created_at": "2026-12-12T16:33:00Z",
      "updated_at": "2026-12-12T16:33:00Z"
    }
  ],
  "total": 8,
  "page": 1,
  "page_size": 20,
  "total_pages": 1
}
```
Library items intentionally omit `transcript_segments` to keep list payloads lightweight. When `total == 0`, `items` is `[]` and `total_pages` is `0`.

### `GET /api/v1/meetings/participants`

Returns distinct participants aggregated across all persisted meetings so library Filters display the full participant directory regardless of pagination slice.

#### Query Parameters
| Parameter | Type | Default | Constraints / Semantics |
| --- | --- | --- | --- |
| `search` | `string` | `null` | Case-insensitive partial match against `participants.name` or `participants.email` (`%`, `_`, `\` escaped). |
| `limit` | `integer` | `100` | Must be between `1` and `200`. |

Returns `ParticipantDirectoryResponse`: `{ "items": [{ "name", "email", "role", "avatar_color", "meeting_count" }], "total": <int> }`, deduplicated by normalized lowercase display name.

---

## 4. Get Meeting Detail

### `GET /api/v1/meetings/{meeting_id}`

Returns full nested meeting data in one request (`selectinload` prevents N+1 queries):
- `participants` ordered by `id`
- `transcript_segments` ordered by `start_ms, id`, each embedding `speaker` (`id`, `name`, `role`, `avatar_color`) and integer millisecond timestamps
- `summary` (object or `null`)
- `action_items` ordered by `id`, each embedding optional `assignee`
- `chapters` ordered by `start_ms, id`
- `key_topics` ordered by `position, id`

Returns `404 Not Found` if `meeting_id` does not exist.

---

## 5. Create Meeting (Metadata Only)

### `POST /api/v1/meetings`

Creates a manual meeting (`source` is always set internally to `"manual"`) and any supplied `participants` inside a single atomic transaction. Clients cannot supply `id`, `source`, `created_at`, or `updated_at` (`extra="forbid"` rejects unknown fields with `422`).

#### Request Example
```json
{
  "title": "Q1 Kickoff Sync",
  "description": "Aligning on Phase 6 transcript import specs.",
  "meeting_date": "2026-12-12T10:30:00-05:00",
  "duration_seconds": 900,
  "media_url": "/media/kickoff.mp3",
  "media_type": "audio",
  "participants": [
    {
      "name": "Taylor Reed",
      "email": "taylor@example.com",
      "role": "Staff Engineer",
      "avatar_color": "#0ea5e9"
    }
  ]
}
```
Returns `201 Created` with the created `MeetingDetail` (`transcript_segments: []`, `summary: null`, `action_items: []`, `chapters: []`, `key_topics: []`).

---

## 6. Update Meeting & Participants

### `PATCH /api/v1/meetings/{meeting_id}`

Uses `model_dump(exclude_unset=True)` / `model_fields_set` semantics so **omitted fields remain unchanged**. Explicitly passing `null` clears nullable fields (`description`, `media_url`, `media_type`), whereas passing `null` for non-nullable fields (`title`, `meeting_date`, `duration_seconds`, `participants`) returns `422`.

#### Participant Synchronization Semantics
When `participants` is omitted, existing participants are untouched. When `participants` is provided as a list:
1. Items with `id` update that existing participant in place (preserving `id` and historical transcript speaker links). Supplying an `id` belonging to another meeting returns `409 Conflict`.
2. Items without `id` (`id: null` or omitted) are inserted as new participants on the meeting.
3. Existing participants omitted from the submitted list are targeted for removal:
   - If referenced by any `transcript_segments` in the meeting, removal is rejected with `409 Conflict` and the transaction rolls back.
   - If referenced only by `action_items`, those tasks are explicitly unassigned (`assignee_id = null`) inside the same transaction before deleting the participant.

#### Temporal Integrity
Reducing `duration_seconds` below any existing transcript segment's `end_ms` or chapter's `end_ms` (`start_ms` when `end_ms` is `null`) is rejected with `409 Conflict`.

---

## 7. Delete Meeting

### `DELETE /api/v1/meetings/{meeting_id}`

Deletes the meeting and cascades via SQLite `ON DELETE CASCADE` to all owned `participants`, `transcript_segments`, `meeting_summaries`, `action_items`, `meeting_chapters`, and `key_topics`. Preserves `seed_history` so deleted seeded meetings do not reappear on subsequent `python -m app.seeds` runs. Returns `204 No Content` (or `404 Not Found` if missing).

---

## 8. Validation, Error Codes & Transaction Ownership

- **Timezone Policy:** Naive datetimes are interpreted as UTC; offset-aware datetimes are normalized to UTC; all persisted/serialized datetimes are UTC.
- **Media URL Policy:** Accepts relative paths starting with `/` (excluding `//`) or `http://` / `https://` URLs with a valid host; rejects unsafe schemes (`javascript:`, `data:`, `file:`) and whitespace.
- **Status Codes:** `200` (OK), `201` (Created), `204` (No Content), `404` (Not Found), `409` (Relational/temporal conflict), `413` (Payload/file too large), `415` (Unsupported file type/binary content), `422` (Validation error), `500` (Safe generic error without stack traces).
- **Framework Note on 422 Responses:** FastAPI request body/form schema errors return `detail` as a list of Pydantic error objects, whereas service-level `HTTPException` validation errors return `detail` as a concise string message.
- **Transaction Ownership:** Service functions in `backend/app/services/meeting_service.py` and `backend/app/services/transcript_service.py` execute writes inside explicit `try / commit / except: rollback` blocks; `get_db()` guarantees session cleanup.

---

## 9. Transcript Import & Parsing (Phase 6)

### 9.1 Supported Transcript Formats
The parser (`backend/app/parsers/transcript_parser.py`) handles UTF-8 BOM, `\r\n` / `\n` line endings, blank lines, normal Unicode, and multiline continuations across:
1. **Format A (`MM:SS` + speaker):** `[00:00] Alex: Good morning everyone.` (also supports `00:00 Alex: ...`, fractional seconds, and `[MM:SS - MM:SS]` ranges).
2. **Format B (`HH:MM:SS` + speaker):** `[00:00:00] Alex: Welcome to the meeting.`
3. **Format C (speaker only, no timestamps):** `Alex: Good morning everyone.`
4. **Format D (plain text lines):** Assigned to fallback speaker `"Unknown Speaker"`.
5. **Optional WebVTT (`.vtt`):** Standard `WEBVTT` cues (`HH:MM:SS.mmm --> HH:MM:SS.mmm`) with `<v Speaker>` or `Speaker:` prefixes.

**Ambiguous mixed input policy:** Mixing timestamped and untimestamped entries in the same transcript is rejected (`422`) rather than guessing partial timestamps. Backward start timestamps in start-only input are rejected (`422`).

### 9.2 Timestamp Parsing, Estimation & Duration
- All timestamps convert to **integer milliseconds** (`00:05` → `5000`, `01:30` → `90000`, `01:02:30` → `3750000`).
- Start-only timestamps derive `end_ms` from the next segment's `start_ms` (and word-count estimation for the final segment).
- Untimestamped inputs (Formats C and D) receive **estimated timestamps** at ~2.5 words/sec (`max(2000, min(30000, round(words / 2.5 * 1000) + 1000))` ms with `500 ms` turn gaps) solely to support simulated playback—they are not real audio recordings.
- Meeting `duration_seconds` is computed automatically as `ceil(max(end_ms) / 1000)`.

### 9.3 Speaker Extraction & Limits
- Speakers are extracted per meeting, trimmed, deduplicated case-insensitively (preserving first-seen casing), assigned deterministic SHA-256 palette `avatar_color`s, and created without inventing personal emails.
- Protective limits: **3 MB** (`MAX_REQUEST_BODY_BYTES`) ASGI overall HTTP request-body limit (`413`, checked via header and streamed byte count before multipart/JSON buffering), **2 MB** max upload file size (`413`), **200,000 characters** max pasted text (`413`), and **2,000 segments** max per transcript (`413`). Note: hosting reverse proxies may impose stricter defaults and should be aligned in deployment.

### 9.4 `POST /api/v1/meetings/import/text`
Accepts JSON (`title`, optional `description`, `meeting_date`, `transcript_text`). Sets `source = "manual"`, imports meeting + participants + segments, generates deterministic meeting intelligence (heuristic summary, extracted tasks, key topics, timestamped chapters) in **one atomic transaction**, and returns `201 Created` (`MeetingDetail`).

```bash
curl -X POST http://127.0.0.1:8000/api/v1/meetings/import/text \
  -H "Content-Type: application/json" \
  -d '{"title":"Product Review","meeting_date":"2026-12-12T10:00:00Z","transcript_text":"[00:00] Alex: Welcome.\n[00:05] Sarah: Ready."}'
```

### 9.5 `POST /api/v1/meetings/import/file`
Accepts `multipart/form-data` form fields (`title`, `meeting_date`, optional `description`) and `file` (`.txt` or `.vtt`). Reads in bounded 64 KB chunks without saving files to disk, inspects actual bytes (rejecting binary/NUL payloads as `415` even if renamed `.txt`, invalid UTF-8 as `422`, >2 MB as `413`), sets `source = "uploaded"`, and returns `201 Created` (`MeetingDetail`).

```bash
curl -X POST http://127.0.0.1:8000/api/v1/meetings/import/file \
  -F "title=Uploaded Review" \
  -F "meeting_date=2026-12-12T10:00:00Z" \
  -F "file=@notes.txt;type=text/plain"
```

---

## 10. Transcript Retrieval & Segment CRUD (Phase 6)

- **`GET /api/v1/meetings/{meeting_id}/transcript?search=`**: Returns chronological segments (`start_ms, id`) with embedded `speaker` (`id`, `name`, `role`, `avatar_color`). Optional `search` performs literal case-insensitive substring matching (no regex or wildcards, no unsafe HTML). Returns `[]` for meetings without segments, or `404` if missing.
- **`POST /api/v1/meetings/{meeting_id}/transcript`**: Adds a segment (`participant_id`, `start_ms`, `end_ms`, `text`). Enforces same-meeting speaker (`409`), `end_ms > start_ms` (`422`), and `end_ms <= duration_seconds * 1000` (`422`—clients must increase `duration_seconds` via `PATCH /api/v1/meetings/{id}` first).
- **`PATCH /api/v1/meetings/{meeting_id}/transcript/{segment_id}`**: Updates text, timestamps, or same-meeting speaker; rejects cross-meeting segment IDs (`404`) and cross-meeting speakers (`409`). Preserves existing summaries and action items.
- **`DELETE /api/v1/meetings/{meeting_id}/transcript/{segment_id}`**: Deletes one segment (`204 No Content`), preserving participants, other segments, summaries, and action items.

---

## 11. Summary, Topics, Chapters & Intelligence Regeneration (Phase 7)

See [MEETING_INTELLIGENCE.md](MEETING_INTELLIGENCE.md) for algorithm details and heuristic disclosure.

- **`GET /api/v1/meetings/{meeting_id}/summary`**: Returns the persisted summary (or `null` if the meeting has no summary yet; `404` if meeting missing).
- **`PATCH /api/v1/meetings/{meeting_id}/summary`**: Partially updates `overview` and/or `notes` (preserving omitted fields), creates a summary if none exists and non-blank content is supplied, and sets `source = "manual"`. Client provenance/ID overrides are rejected (`422`).
- **`GET/POST/PATCH/DELETE /api/v1/meetings/{meeting_id}/topics`**: Lists (`position, id`), adds (unique name per meeting, `409` on duplicate), edits, and deletes key topics (`404` on cross-meeting access).
- **`GET/POST/PATCH/DELETE /api/v1/meetings/{meeting_id}/chapters`**: Lists (`start_ms, id`), adds, edits, and deletes chronological chapters enforcing `end_ms > start_ms` and meeting duration bounds (`422`), plus cross-meeting isolation (`404`).
- **`POST /api/v1/meetings/{meeting_id}/intelligence/regenerate`**: Requires `confirm_overwrite: true` (`409 Conflict` otherwise) when `summary`, `key_topics`, or `chapters` already exist; returns `422` if no transcript segments exist. Replaces summary, topics, and chapters from the persisted transcript while **always preserving existing action items** (`include_new_action_items: true` optionally appends non-duplicate newly detected commitments).

```bash
curl -X POST http://127.0.0.1:8000/api/v1/meetings/9/intelligence/regenerate \
  -H "Content-Type: application/json" \
  -d '{"confirm_overwrite":true,"include_new_action_items":false}'
```

---

## 12. Action Item Lifecycle & Task Management

Action items belong to a single meeting (`meeting_id`) and optionally reference an attendee of that same meeting (`assignee_id`, enforced via a composite foreign key). Extracted tasks created during transcript import and user-created tasks share the same lifecycle endpoints.

### Endpoints

- `GET /api/v1/meetings/{meeting_id}/action-items`:
  - Ordered deterministically by `id ASC`.
  - Optional query filters: `status=all|pending|completed` (default `all`) and `assignee_id` (positive integer).
  - Returns `404` if the meeting does not exist.
- `POST /api/v1/meetings/{meeting_id}/action-items`:
  - Request body: `{ "description": "...", "assignee_id": 2, "due_date": "2026-12-18" }` (`assignee_id` and `due_date` optional).
  - Trims `description`, rejects blank/null/oversized (`> 2000` chars) descriptions, defaults `is_completed=false` and `completed_at=null`.
  - Returns `409 Conflict` if `assignee_id` does not belong to `meeting_id`.
  - Returns `201 Created` with nested `assignee` metadata (`null` when unassigned).
- `GET /api/v1/action-items`:
  - Returns a paginated cross-meeting feed (`ActionItemFeedResponse`: `items`, `total`, `page`, `page_size`, `total_pages`) ordered newest first (`created_at DESC, id DESC`).
  - Supports `status` (`all | pending | completed`), `source` (`seeded | manual | uploaded`), `search` (case-insensitive substring match against `action_items.description` or `meetings.title`), `page` (`>= 1`), and `page_size` (`1–200`, default `50`).
  - Enriches each task with `meeting_title`, `meeting_date`, and `meeting_source` for the global Task Manager.
- `GET /api/v1/action-items/{action_item_id}`:
  - Returns `200 OK` with nested `assignee`, or `404` if not found.
- `PATCH /api/v1/action-items/{action_item_id}`:
  - Partial update supporting `description`, `assignee_id`, `due_date`, and `is_completed`.
  - Omitted fields remain unchanged. Explicit `assignee_id: null` unassigns the task; explicit `due_date: null` clears the deadline. Explicit `description: null` or `is_completed: null` is rejected (`422`).
  - Completion semantics:
    - `false -> true`: sets `is_completed=true` and `completed_at` to current UTC timestamp.
    - `true -> true`: preserves the original `completed_at` timestamp.
    - `true -> false`: sets `is_completed=false` and `completed_at=null`.
    - `false -> false`: keeps `completed_at=null`.
    - Updating `description`, `assignee_id`, or `due_date` without toggling `is_completed` preserves completion state and `completed_at`.
  - Returns `409 Conflict` if reassigned to a participant outside the task's meeting.
- `DELETE /api/v1/action-items/{action_item_id}`:
  - Deletes the task and returns `204 No Content` (`404` if missing).

### Regeneration & Deletion Notes

- Running `POST /api/v1/meetings/{meeting_id}/intelligence/regenerate` preserves existing action items by default (`include_new_action_items=false`), so completed, edited, or deleted tasks are not overwritten or restored.
- Removing a participant via `PATCH /api/v1/meetings/{meeting_id}` succeeds if they only hold action-item assignments (tasks are transactionally unassigned to `assignee_id=null` without deleting the tasks), whereas participants referenced by transcript segments cannot be removed (`409 Conflict`). Direct database deletion remains guarded by composite foreign keys (`NO ACTION` / `RESTRICT`). Deleting a meeting cascades and removes all owned records.

### Examples

```bash
# List pending tasks for meeting 1
curl "http://localhost:8000/api/v1/meetings/1/action-items?status=pending"

# Create a task
curl -X POST "http://localhost:8000/api/v1/meetings/1/action-items" \
  -H "Content-Type: application/json" \
  -d '{"description":"Review updated API spec","assignee_id":2,"due_date":"2026-12-18"}'

# Mark task completed
curl -X PATCH "http://localhost:8000/api/v1/action-items/1" \
  -H "Content-Type: application/json" \
  -d '{"is_completed":true}'

# Unassign and reopen task
curl -X PATCH "http://localhost:8000/api/v1/action-items/1" \
  -H "Content-Type: application/json" \
  -d '{"assignee_id":null,"is_completed":false}'

# Delete task
curl -X DELETE "http://localhost:8000/api/v1/action-items/1"
```

---

## 13. Current Limitations & Upcoming Phases

- **Phase 8 Scope:** Action items support full independent CRUD, assignment, due dates, and completion lifecycle via REST endpoints. Summaries remain generated via deterministic local heuristics (or seeded fixtures), not an external LLM.
- **Phase 9 (Next):** Backend hardening, deployment readiness verification (including production reverse-proxy request-body limits alongside the 2 MB bounded upload reader), and operational checks.
- **Frontend Integration:** Fireflies UI, media playback sync, and confirmation modals remain pending for upcoming frontend phases.

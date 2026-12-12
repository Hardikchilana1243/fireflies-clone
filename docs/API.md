# REST API Reference — Fireflies.ai Clone

Base prefix: `/api/v1` (configured via `API_V1_PREFIX`).
Interactive OpenAPI / Swagger UI: `/docs` (JSON schema at `/openapi.json`).

---

## 1. Endpoints Overview

| Method | Path | Summary | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Service health probe | `200 OK` |
| `GET` | `/api/v1/meetings` | List meetings with search, filters, sort, and pagination | `200 OK` |
| `GET` | `/api/v1/meetings/{meeting_id}` | Full nested meeting detail workspace payload | `200 OK` |
| `POST` | `/api/v1/meetings` | Create manual meeting metadata and participants | `201 Created` |
| `PATCH` | `/api/v1/meetings/{meeting_id}` | Partially update meeting metadata and participants | `200 OK` |
| `DELETE` | `/api/v1/meetings/{meeting_id}` | Delete meeting and cascade-remove owned content | `204 No Content` |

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
- **Status Codes:** `200` (OK), `201` (Created), `204` (No Content), `404` (Not Found), `409` (Relational/temporal conflict), `422` (Validation error), `500` (Safe generic error without stack traces).
- **Transaction Ownership:** Service functions in `backend/app/services/meeting_service.py` execute writes inside explicit `try / commit / except: rollback` blocks; `get_db()` guarantees session cleanup.

---

## 9. Current Limitations & Upcoming Phases

- **Phase 5 Scope:** Covers meeting metadata and participant CRUD plus full detail retrieval.
- **Phase 6 (Next):** Will add pasted and `.txt` uploaded transcript parsing, timestamped segment creation, and transactional transcript import.
- **Later Phases:** Summary editing/generation, action item CRUD endpoints, and Fireflies UI/player sync.

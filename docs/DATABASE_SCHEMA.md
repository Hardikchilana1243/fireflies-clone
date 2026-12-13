# Database Schema — Fireflies.ai Clone

This document specifies the relational SQLite database schema implemented with SQLAlchemy 2.x in `backend/app/models/` and managed via Alembic migrations (`backend/alembic/`, initial revision `aa882b492147`; `Base.metadata.create_all()` is not called at application startup).

---

## 1. Design Overview

The schema models a post-meeting workspace around **seven normalized core tables** sharing a single `DeclarativeBase` (`backend/app/db/base.py`):

1. `meetings` — Core meeting metadata, media source metadata, and recency/search fields.
2. `participants` — Meeting-scoped attendees/speakers (not global user accounts).
3. `transcript_segments` — Individual speaker-attributed utterances with integer millisecond timestamps.
4. `meeting_summaries` — One-to-one editable overview and detailed notes.
5. `action_items` — Follow-up tasks owned by a meeting and optionally assigned to a same-meeting participant.
6. `meeting_chapters` — Chronological chapters with millisecond timestamps for media seeking.
7. `key_topics` — Ordered discussion topics with per-meeting uniqueness.

Authentication, organizations, billing, and external integrations are intentionally excluded per assignment scope (assuming a default logged-in user).

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    meetings ||--o{ participants : "has"
    meetings ||--o{ transcript_segments : "contains"
    meetings ||--o| meeting_summaries : "has one"
    meetings ||--o{ action_items : "tracks"
    meetings ||--o{ meeting_chapters : "defines"
    meetings ||--o{ key_topics : "highlights"

    participants ||--o{ transcript_segments : "speaks (same meeting)"
    participants o|--o{ action_items : "assigned to (same meeting)"

    meetings {
        INTEGER id PK
        VARCHAR_255 title
        TEXT description
        DATETIME meeting_date
        INTEGER duration_seconds
        TEXT media_url
        VARCHAR_20 media_type
        VARCHAR_32 source
        DATETIME created_at
        DATETIME updated_at
    }

    participants {
        INTEGER id PK
        INTEGER meeting_id FK
        VARCHAR_150 name
        VARCHAR_255 email
        VARCHAR_100 role
        VARCHAR_32 avatar_color
        DATETIME created_at
        DATETIME updated_at
    }

    transcript_segments {
        INTEGER id PK
        INTEGER meeting_id FK
        INTEGER participant_id FK
        INTEGER start_ms
        INTEGER end_ms
        TEXT text
        DATETIME created_at
        DATETIME updated_at
    }

    meeting_summaries {
        INTEGER id PK
        INTEGER meeting_id UK_FK
        TEXT overview
        TEXT notes
        VARCHAR_32 source
        DATETIME created_at
        DATETIME updated_at
    }

    action_items {
        INTEGER id PK
        INTEGER meeting_id FK
        INTEGER assignee_id FK
        TEXT description
        BOOLEAN is_completed
        DATE due_date
        DATETIME completed_at
        DATETIME created_at
        DATETIME updated_at
    }

    meeting_chapters {
        INTEGER id PK
        INTEGER meeting_id FK
        VARCHAR_255 title
        TEXT description
        INTEGER start_ms
        INTEGER end_ms
        DATETIME created_at
        DATETIME updated_at
    }

    key_topics {
        INTEGER id PK
        INTEGER meeting_id FK
        VARCHAR_120 name
        TEXT description
        INTEGER position
        DATETIME created_at
        DATETIME updated_at
    }
```

---

## 3. Table Definitions

All seven tables inherit `created_at` and `updated_at` from `TimestampMixin` (`UTCDateTime`, non-null, server default `CURRENT_TIMESTAMP`, Python default/onupdate `utc_now()`).

### 3.1 `meetings` (`backend/app/models/meeting.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `title` | `VARCHAR(255)` | No | — | Non-blank required |
| `description` | `TEXT` | Yes | `NULL` | Optional meeting context |
| `meeting_date` | `DATETIME` (`UTCDateTime`) | No | — | Meeting start/occurrence timestamp (UTC) |
| `duration_seconds` | `INTEGER` | No | `0` | Must be `>= 0` |
| `media_url` | `TEXT` | Yes | `NULL` | Optional local/remote media URL; simulated playback used when absent |
| `media_type` | `VARCHAR(20)` | Yes | `NULL` | `'audio'`, `'video'`, or `NULL` |
| `source` | `VARCHAR(32)` | No | `'manual'` | `'seeded'`, `'manual'`, or `'uploaded'` |
| `created_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC creation timestamp |
| `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC last-updated timestamp |

### 3.2 `participants` (`backend/app/models/participant.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | FK → `meetings.id` (`ON DELETE CASCADE`) |
| `name` | `VARCHAR(150)` | No | — | Non-blank required; duplicate names allowed |
| `email` | `VARCHAR(255)` | Yes | `NULL` | Optional |
| `role` | `VARCHAR(100)` | Yes | `NULL` | Optional display role |
| `avatar_color` | `VARCHAR(32)` | Yes | `NULL` | Optional UI color token |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

### 3.3 `transcript_segments` (`backend/app/models/transcript_segment.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | FK → `meetings.id` (`ON DELETE CASCADE`) |
| `participant_id` | `INTEGER` | No | — | Composite FK `(meeting_id, participant_id)` → `participants(meeting_id, id)` (`ON DELETE NO ACTION`) |
| `start_ms` | `INTEGER` | No | — | Milliseconds (`>= 0`) |
| `end_ms` | `INTEGER` | No | — | Milliseconds (`> start_ms`) |
| `text` | `TEXT` | No | — | Non-blank utterance text |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

### 3.4 `meeting_summaries` (`backend/app/models/meeting_summary.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | Unique FK → `meetings.id` (`ON DELETE CASCADE`) |
| `overview` | `TEXT` | No | `""` | Editable high-level summary |
| `notes` | `TEXT` | No | `""` | Independently editable detailed notes |
| `source` | `VARCHAR(32)` | No | `'manual'` | `'seeded'`, `'mocked'`, `'heuristic'`, or `'manual'` |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

### 3.5 `action_items` (`backend/app/models/action_item.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | FK → `meetings.id` (`ON DELETE CASCADE`) |
| `assignee_id` | `INTEGER` | Yes | `NULL` | Nullable; composite FK `(meeting_id, assignee_id)` → `participants(meeting_id, id)` (`ON DELETE NO ACTION`) |
| `description` | `TEXT` | No | — | Non-blank task description |
| `is_completed` | `BOOLEAN` | No | `0` (`False`) | Completion flag |
| `due_date` | `DATE` | Yes | `NULL` | Optional due date |
| `completed_at` | `DATETIME` | Yes | `NULL` | Must be `NULL` when open and non-null when completed |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

### 3.6 `meeting_chapters` (`backend/app/models/meeting_chapter.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | FK → `meetings.id` (`ON DELETE CASCADE`) |
| `title` | `VARCHAR(255)` | No | — | Non-blank chapter title |
| `description` | `TEXT` | Yes | `NULL` | Optional chapter summary |
| `start_ms` | `INTEGER` | No | — | Milliseconds (`>= 0`) |
| `end_ms` | `INTEGER` | Yes | `NULL` | Nullable; if present must satisfy `end_ms > start_ms` |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

### 3.7 `key_topics` (`backend/app/models/key_topic.py`)

| Column | Type | Nullable | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `INTEGER` | No | Auto | Primary key |
| `meeting_id` | `INTEGER` | No | — | FK → `meetings.id` (`ON DELETE CASCADE`) |
| `name` | `VARCHAR(120)` | No | — | Non-blank topic name |
| `description` | `TEXT` | Yes | `NULL` | Optional elaboration |
| `position` | `INTEGER` | No | `0` | Display order (`>= 0`) |
| `created_at` / `updated_at` | `DATETIME` | No | `CURRENT_TIMESTAMP` | UTC audit timestamps |

---

## 4. Relationships & Cardinality

- `Meeting` **1 : N** `Participant`
- `Meeting` **1 : N** `TranscriptSegment` (ordered by `start_ms, id`)
- `Meeting` **1 : 0..1** `MeetingSummary` (newly created meetings may temporarily have no summary)
- `Meeting` **1 : N** `ActionItem` (ordered by `id`)
- `Meeting` **1 : N** `MeetingChapter` (ordered by `start_ms, id`)
- `Meeting` **1 : N** `KeyTopic` (ordered by `position, id`)
- `Participant` **1 : N** `TranscriptSegment` (same meeting enforced)
- `Participant` **0..1 : N** `ActionItem` (optional assignee; same meeting enforced)

---

## 5. Constraints & Indexes

### 5.1 Unique Constraints
- `uq_participants_meeting_id_id` on `participants(meeting_id, id)` — Required parent key target for same-meeting composite foreign keys.
- `uq_meeting_summaries_meeting_id` on `meeting_summaries(meeting_id)` — Enforces one-to-one meeting summary cardinality.
- `uq_key_topics_meeting_name` on `key_topics(meeting_id, name)` — Prevents exact duplicate topic names within the same meeting.

### 5.2 Check Constraints
- **Non-blank text enforcement** (`length(trim(<col>, ' ' || char(9) || char(10) || char(13))) > 0`):
  - `ck_meetings_title_non_blank`
  - `ck_participants_name_non_blank`
  - `ck_transcript_segments_text_non_blank`
  - `ck_action_items_description_non_blank`
  - `ck_meeting_chapters_title_non_blank`
  - `ck_key_topics_name_non_blank`
- **Enumerated values:**
  - `ck_meetings_source_valid` (`'seeded'`, `'manual'`, `'uploaded'`)
  - `ck_meetings_media_type_valid` (`NULL`, `'audio'`, `'video'`)
  - `ck_meeting_summaries_source_valid` (`'seeded'`, `'mocked'`, `'heuristic'`, `'manual'`)
- **Numeric & timestamp invariants:**
  - `ck_meetings_duration_non_negative` (`duration_seconds >= 0`)
  - `ck_transcript_segments_start_ms_non_negative` (`start_ms >= 0`)
  - `ck_transcript_segments_end_after_start` (`end_ms > start_ms`)
  - `ck_meeting_chapters_start_ms_non_negative` (`start_ms >= 0`)
  - `ck_meeting_chapters_end_after_start` (`end_ms IS NULL OR end_ms > start_ms`)
  - `ck_key_topics_position_non_negative` (`position >= 0`)
- **Task state consistency:**
  - `ck_action_items_completion_consistency`: `(is_completed = 0 AND completed_at IS NULL) OR (is_completed = 1 AND completed_at IS NOT NULL)`

### 5.3 Indexes & Rationale
- `ix_meetings_meeting_date` (`meetings.meeting_date`) — Recency sorting and date filtering in the Meetings Library.
- `ix_meetings_title` (`meetings.title`) — Title search/filtering.
- `ix_participants_meeting_id` (`participants.meeting_id`) — Fast loading of meeting attendees.
- `ix_participants_name` (`participants.name`) — Filtering meetings by participant name.
- `ix_transcript_segments_meeting_start_ms` (`transcript_segments.meeting_id, start_ms`) — Chronological transcript retrieval and time-based lookups.
- `ix_transcript_segments_participant_id` (`transcript_segments.participant_id`) — Speaker reference checks and participant-level filtering.
- `ix_action_items_meeting_completed` (`action_items.meeting_id, is_completed`) — Meeting task list retrieval and open/completed filtering.
- `ix_action_items_assignee_id` (`action_items.assignee_id`) — Assignee lookups and safe participant removal checks.
- `ix_meeting_chapters_meeting_start_ms` (`meeting_chapters.meeting_id, start_ms`) — Chronological chapter loading.
- `ix_key_topics_meeting_position` (`key_topics.meeting_id, position`) — Ordered topic display.

*(Redundant indexes on `meeting_summaries.meeting_id` are omitted because `uq_meeting_summaries_meeting_id` already creates an index in SQLite.)*

---

## 6. Same-Meeting Foreign Key Enforcement & Deletion Policies

### 6.1 Composite Foreign Keys
Both `transcript_segments` and `action_items` reference `participants` using composite foreign keys paired with `uq_participants_meeting_id_id`:
- `fk_transcript_segments_meeting_participant`: `(meeting_id, participant_id) -> participants(meeting_id, id)`
- `fk_action_items_meeting_assignee`: `(meeting_id, assignee_id) -> participants(meeting_id, id)`

This guarantees at the database level that a transcript speaker or action-item assignee belongs to the **exact same meeting** as the segment or task. Because SQLite uses SQL `MATCH SIMPLE` semantics, an unassigned `ActionItem` (`meeting_id = M, assignee_id = NULL`) satisfies the composite foreign key cleanly.

### 6.2 Cascade Deletion Strategy
Every child table declares `meeting_id` with `ON DELETE CASCADE` referencing `meetings.id`.
- **Direct SQL (`DELETE FROM meetings WHERE id = ?`):** SQLite atomically deletes the meeting and cascades across all six child tables without affecting any other meeting.
- **ORM (`session.delete(meeting)`):** `Meeting.participants` uses `cascade="save-update, merge"` with `passive_deletes="all"`, while the other five owned relationships use `cascade="all, delete-orphan"` with `passive_deletes=True`. This prevents SQLAlchemy from issuing a premature `DELETE FROM participants` before `DELETE FROM meetings` cascades to `transcript_segments` and `action_items` when `participants` is partially loaded in memory.

### 6.3 Participant Deletion Policy
`fk_transcript_segments_meeting_participant` and `fk_action_items_meeting_assignee` use `ON DELETE NO ACTION` (and **never** `ON DELETE SET NULL`, which could violate non-null `meeting_id` on composite FKs):
- Referenced speakers in `transcript_segments` **cannot** be silently deleted (`IntegrityError`), preserving transcript attribution.
- Participants assigned to `action_items` **cannot** be deleted while assigned (`IntegrityError`).
- Future service layers may explicitly unassign `action_item.assignee = None` (clearing only `assignee_id` while keeping `meeting_id` intact) before deleting an otherwise unreferenced participant.
- Deleting the parent `Meeting` still removes all participants, segments, tasks, summaries, chapters, and topics cleanly.

---

## 7. Normalization, Timestamps & Player Synchronization

- **Why `transcript_segments` is a separate normalized table:** Storing individual utterances instead of one monolithic transcript blob enables speaker attribution, clickable millisecond timestamps, chronological ordering, segment-level search highlighting, and future global transcript search.
- **Why `meeting_summaries`, `action_items`, `meeting_chapters`, and `key_topics` are separate tables:** Overview/notes are independently editable from task checkboxes, due dates, assignees, chronological chapter markers, and ordered topics without duplicating JSON payloads or risking partial-update anomalies.
- **UTC Timestamp Convention:** `UTCDateTime` (`backend/app/db/base.py`) converts inbound datetimes to UTC and attaches `timezone.utc` when reading rows back from SQLite, avoiding naive-vs-aware comparison errors.
- **Media Player Synchronization:** Transcript and chapter boundaries use **integer milliseconds** (`start_ms`, `end_ms`) to prevent floating-point drift. The frontend converts `ms / 1000` when reading or setting `HTMLMediaElement.currentTime` (or drives a millisecond timer when using simulated playback).

---

## 8. SQLite Limitations & Future Service-Layer Validation

### SQLite Limitations Relevant Here
1. **`VARCHAR(N)` lengths are not enforced by SQLite:** SQLite treats `VARCHAR` as `TEXT` affinity; maximum lengths (`title <= 255`, `name <= 150`, etc.) must be validated by Pydantic request schemas.
2. **No native timezone storage:** Handled consistently at the ORM boundary by `UTCDateTime`.
3. **Single-writer concurrency:** Mitigated via `timeout=30` and `PRAGMA busy_timeout = 30000` per connection.
4. **Foreign keys disabled by default:** Enforced on every connection via `PRAGMA foreign_keys = ON`.

### Validation Deferred to Future Service & Schema Layers
- Cross-table bounds checks (e.g., warning/rejecting transcript or chapter `end_ms` beyond `meetings.duration_seconds * 1000` when media duration is known).
- Pydantic validation of `String` max lengths, email format, URL syntax, and non-empty strings before DB writes.
- Explicit unassignment workflow before removing an unreferenced participant.

---

## 9. Alembic Migrations & Technical `seed_history` Table (Phase 4)

### 9.1 Alembic Setup & Conventions
- **Configuration:** `backend/alembic.ini` leaves `sqlalchemy.url` blank so `backend/alembic/env.py` loads `get_settings().DATABASE_URL` dynamically (the exact same SQLite database and path resolution used by FastAPI).
- **Engine & Batch Support:** `env.py` calls `create_db_engine()`, creating parent directories automatically, enabling `PRAGMA foreign_keys = ON`, and configuring `render_as_batch=True` for SQLite-safe future table alterations.
- **Custom Type Rendering:** `UTCDateTime` columns render as standard `sa.DateTime(timezone=True)` inside migration scripts so historical revisions have zero dependency on mutable application models.
- **Initial Revision:** `aa882b492147` (`create core meeting intelligence schema`) creates all seven business tables plus `seed_history` in dependency order and drops them in reverse dependency order on downgrade.

### 9.2 Technical `seed_history` Metadata Table
`seed_history` (`backend/app/seeds/history.py`) is infrastructure metadata—**not** an eighth business entity:

| Column | Type | Nullable | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | No | Primary key |
| `seed_key` | `VARCHAR(100)` | No | Unique identifier for a seed dataset (`initial_meetings_v1`) |
| `version` | `VARCHAR(32)` | No | Seed dataset version (`1.0.0`) |
| `applied_at` | `DATETIME` | No | UTC timestamp when the seed was applied |
| `notes` | `TEXT` | Yes | Concise summary of applied seed count |

### 9.3 Idempotent Seed Dataset & Media Placeholder Strategy
- Running `python -m app.seeds` from `backend/` validates and inserts **8 original offline meetings** (`Engineering Weekly Standup`, `Product Roadmap — Q1 Planning`, `Client Discovery Call`, `Sprint Planning — Sprint 24`, `Marketing Strategy Review`, `UI/UX Design Review`, `Customer Feedback Session`, `Quarterly Business Review`) in a single atomic transaction, then records `initial_meetings_v1` in `seed_history`.
- Subsequent runs detect `seed_history.seed_key == 'initial_meetings_v1'` and exit without modifying, duplicating, or restoring edited, deleted, or manually created meetings.
- All 8 seeded meetings currently leave `media_url` and `media_type` `NULL` for simulated playback compatibility; `Engineering Weekly Standup` is designated as the candidate for an original short sample recording in Phase 15.

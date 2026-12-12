# Meeting Intelligence Engine — Fireflies.ai Clone

> **Important Disclosure:** This application generates meeting intelligence using **seeded** sample content and **deterministic heuristic/extractive algorithms** implemented locally in Python—**not** an external LLM or cloud AI API. This approach is explicitly permitted by the Arcfront assignment ("Seeded, mocked or generated summaries"), requires zero API keys or internet access, and produces reproducible, grounded results.

---

## 1. Architecture Overview

The intelligence pipeline lives in `backend/app/intelligence/` and is completely independent of FastAPI and SQLAlchemy:

- `types.py` — Typed `IntelligenceInput` and `GeneratedIntelligence` dataclasses.
- `_text.py` — Stop-word removal, greeting/filler detection, sentence splitting, and technical acronym formatting.
- `summarizer.py` — Extractive sentence scoring and explicit decision detection.
- `action_extractor.py` — Commitment-pattern matching, same-meeting assignee resolution, and conservative deadline parsing.
- `topic_extractor.py` — Unigram/bigram frequency & relevance scoring excluding speaker names and generic verbs.
- `chapter_generator.py` — Lexical-shift boundary detection producing chronological timestamped chapters.
- `generator.py` — Orchestrator (`generate_meeting_intelligence()`).

Persistence and HTTP endpoints are coordinated by `backend/app/services/intelligence_service.py` without duplicating algorithms.

---

## 2. Generation Algorithms & Rules

### 2.1 Summary Generation (`summarizer.py`)
- Splits segments into unique sentences, filtering pure greetings/sign-offs (`"Good morning everyone."`, `"Sounds good."`).
- Scores substantive sentences by non-stopword term frequency, length, and requirement/decision/status cues, preserving chronological order in `## Key Discussion Points`.
- Detects explicit decisions (`agreed`, `decided`, `approved`, `confirmed`, `finalized`, `settled on`) while rejecting questions and negated/undecided statements. When no decision exists in the transcript, `## Decisions Made` is omitted rather than fabricated.
- Persists generated summaries with `source = "heuristic"`, preserving `"seeded"` on seeded data and switching to `"manual"` on user edits (`PATCH /summary`).

### 2.2 Action Item Extraction (`action_extractor.py`)
- Matches explicit commitments:
  - **Named participant** (`"Sarah will update the dashboard."`): resolves against same-meeting participants using full name or unambiguous unique first name (ambiguous shared first names stay unassigned).
  - **First-person** (`"I will complete the API testing."`): assigns to the speaking participant.
  - **Collective** (`"We need to schedule a follow-up meeting."`): leaves `assignee_id = null`.
- Filters out questions (`?`), negations (`won't`, `don't`, `not going to`), hypotheticals (`if`, `might`, `maybe`, `would`), and completed historical work (`already completed`, `yesterday`).
- Resolves `due_date` only when unambiguous relative to `meeting_date` (`YYYY-MM-DD`, `Month Day`, `today`, `tomorrow`, direct `by Friday`). Ambiguous phrases (`"next week"`, `"soon"`) remain in `description` with `due_date = null`.
- Extracted tasks always start incomplete (`is_completed = false`, `completed_at = null`) and are deduplicated. Transcripts with no commitments produce `[]`.

### 2.3 Key Topic Extraction (`topic_extractor.py`)
- Removes stop words, speaker names, and generic conversation verbs.
- Ranks bigrams (e.g., `Database Performance`, `API Testing`) ahead of covered unigrams, scaling topic count (`1–6`) to transcript length without inventing filler topics.

### 2.4 Timestamped Chapter Generation (`chapter_generator.py`)
- Uses adjacent-window Jaccard lexical similarity across content tokens to detect topic shifts and select chronological boundaries (falling back to balanced grouping when vocabulary is uniform).
- Every chapter references actual transcript segment `start_ms` and `end_ms` bounds (`0 <= start_ms < end_ms <= duration_seconds * 1000`).

---

## 3. Import Integration & Transaction Ownership

`transcript_service.import_meeting_from_text()` (used by both `/import/text` and `/import/file`) runs:
1. Parse transcript -> create `Meeting`, `Participant`s, and `TranscriptSegment`s -> `flush`.
2. Call `intelligence_service.persist_generated_intelligence_for_meeting()` (which stages `MeetingSummary`, `KeyTopic`s, `MeetingChapter`s, and `ActionItem`s **without committing**).
3. Commit the entire operation once. Any failure rolls back the full import cleanly.

---

## 4. Regeneration & User-Edit Preservation Policy

`POST /api/v1/meetings/{meeting_id}/intelligence/regenerate`:
- Requires `confirm_overwrite: true` (`409 Conflict` otherwise) whenever any `summary`, `key_topics`, or `chapters` already exist.
- Never runs automatically when editing individual transcript segments.
- **Protects action items:** Existing action items (descriptions, completion states, `completed_at`, assignees, due dates) are **never deleted, reset, or overwritten** during regeneration. Newly discovered commitments are appended only when `include_new_action_items: true` using conservative duplicate filtering.

---

## 5. Known Limitations

- Heuristic extraction relies on English lexical patterns and may miss subtle implicit commitments or sarcasm.
- Short transcripts (1–3 segments) intentionally yield minimal topics and a single chapter rather than fabricated detail.
- Production reverse-proxy/hosting request-body size limits (complementing the 2 MB application chunk reader) remain an operational verification item for Phase 9 and deployment.

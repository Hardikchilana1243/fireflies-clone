# Fireflies.ai Clone — Database-Backed Meeting Notepad (Phase 14)

Documents the standalone `/meetings/[meetingId]` Meeting Notepad workspace built against official Fireflies Notepad references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_07.png`) with dark-theme adaptation matching the authenticated Phase 12B palette.

---

## 1. Component Architecture (`frontend/src/features/notepad/`)

- **`MeetingNotepad`:** Orchestrates `useMeetingDetail(meetingId)` (`GET /api/v1/meetings/{id}` with `AbortSignal`, meeting-specific TanStack Query key), strict positive-integer ID validation, `NotepadLoadingState`, `404` Not Found / Backend Error + Retry states, panel expansion mode (`split | summary | transcript`), tool drawer state, controlled `MediaPlayer` interface, and `MeetingDetailsDrawer`.
- **`NotepadHeader` (`52px`):** Breadcrumb back button restoring the last `/meetings?...` filter/sort URL (`sessionStorage` key `ff:last-meetings-url`, fallback `/meetings`), meeting title, dropdown menu (`Meeting details`, `Copy meeting link`, disabled Phase 18 `Rename` / `Delete`), `Details` control, and `Share` placeholder + copy URL button.
- **`NotepadToolRail` (`48px`) & `NotepadToolDrawer`:** Left vertical icon rail (`Smart Search`, `Index`, `Soundbites`, `Comments`, `Bookmarks`). `Index` jumps directly to summary sections and switches to `Chapters` when selected; `Smart Search` displays real meeting participants and `key_topics`; `Soundbites`, `Comments`, and `Bookmarks` remain explicit optional placeholders.
- **`SummaryPanel` (`58%` default):** Fireflies General Summary hierarchy (`Notes` / `Chapters` segmented toggle, `Keywords`, `Overview`, safely parsed `Notes` supporting headings/lists/`**bold**`/`` `code` `` as pure React nodes with zero raw HTML or unsafe links, `Chapters`, read-only `Action items`), copy-summary action, honest `summary.source` badge (`seeded`, `heuristic`, `manual`), and Phase 17 `Edit`/`Regenerate` triggers.
- **`TranscriptPanel` & `TranscriptSegment` (`42%` default):** Chronologically sorted (`start_ms, id`) speaker-labeled turns with square `Avatar`, speaker name, formatted `MM:SS`/`HH:MM:SS` timestamp buttons wired to `onSeek`, stable `data-segment-id`/`data-start-ms` attributes for Phase 15 sync, and Phase 16 Search / Phase 18 Edit placeholders.
- **`ChaptersPanel` & `ActionItemsSection`:** Timestamped chapter cards with `onSeek` interface and read-only persisted action items (`description`, `assignee`, `is_completed`, `due_date`).
- **`MediaPlayer` (`54px` docked footer):** Controlled player foundation (`currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate`, `onSeek`, `onPlay`, `onPause`, `onPlaybackRateChange`), displaying real `duration_seconds` and honest `"No recording attached · Phase 15"` status.

---

## 2. Phase Boundaries & Known Differences

- **Reserved for Upcoming Phases:** Live playback clock & bidirectional transcript sync (Phase 15), in-transcript keyword search & match highlighting (Phase 16), persistent summary editing & action item CRUD/completion (Phase 17), meeting creation/upload/edit/delete & transcript editing (Phase 18).
- **Visual Adaptation:** Authenticated populated Notepad screenshots were unavailable; layout/typography follow Phase 10A KB references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_07.png`) adapted cleanly to both the authenticated dark theme and crisp light theme.
- **Previous Phase 13 Note:** Participant directory lookup and filtering continue to use normalized single-name substring matching without refactoring the per-meeting participant identity schema.

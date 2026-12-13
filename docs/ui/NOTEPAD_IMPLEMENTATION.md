# Fireflies.ai Clone — Database-Backed Meeting Notepad (Phases 14–15)

Documents the standalone `/meetings/[meetingId]` Meeting Notepad workspace built against official Fireflies Notepad references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_07.png`) with dark-theme adaptation matching the authenticated Phase 12B palette.

---

## 1. Component Architecture (`frontend/src/features/notepad/`)

- **`MeetingNotepad`:** Orchestrates `useMeetingDetail(meetingId)` (`GET /api/v1/meetings/{id}` with `AbortSignal`, meeting-specific TanStack Query key), strict positive-integer ID validation, `NotepadLoadingState`, `404` Not Found / Backend Error + Retry states, panel expansion mode (`split | summary | transcript`), tool drawer state, shared `useMeetingPlayback` controller, and `MeetingDetailsDrawer`.
- **`NotepadHeader` (`52px`):** Breadcrumb back button restoring the last `/meetings?...` filter/sort URL (`sessionStorage` key `ff:last-meetings-url`, fallback `/meetings`), meeting title, dropdown menu (`Meeting details`, `Copy meeting link`, disabled Phase 18 `Rename` / `Delete`), `Details` control, and `Share` placeholder + copy URL button.
- **`NotepadToolRail` (`48px`) & `NotepadToolDrawer`:** Left vertical icon rail (`Smart Search`, `Index`, `Soundbites`, `Comments`, `Bookmarks`). `Index` jumps directly to summary sections and switches to `Chapters` when selected; `Smart Search` displays real meeting participants and `key_topics`; `Soundbites`, `Comments`, and `Bookmarks` remain explicit optional placeholders.
- **`SummaryPanel` (`58%` default):** Fireflies General Summary hierarchy (`Notes` / `Chapters` segmented toggle, `Keywords`, `Overview`, safely parsed `Notes` supporting headings/lists/`**bold**`/`` `code` `` as pure React nodes with zero raw HTML or unsafe links, `Chapters`, read-only `Action items`), copy-summary action, honest `summary.source` badge (`seeded`, `heuristic`, `manual`), and Phase 17 `Edit`/`Regenerate` triggers.
- **`TranscriptPanel` & `TranscriptSegment` (`42%` default):** Chronologically sorted (`start_ms, id`) speaker-labeled turns with square `Avatar`, speaker name, formatted `MM:SS`/`HH:MM:SS` timestamp buttons, and text click/keyboard (`Enter`/`Space`) seeking (preserving text selection/copying via `window.getSelection()`). Active segment highlighting (`bg-ff-active-bg`, `border-ff-brand`, `text-ff-active-line`) is synchronized to `currentTimeMs` and auto-scrolls only the transcript container when the active segment leaves the viewport, with manual-scroll detection and a `"Follow playback"` resume button.
- **`ChaptersPanel` & `ActionItemsSection`:** Timestamped chapter cards wired to shared `onSeek` (preserving play/pause state) and read-only persisted action items (`description`, `assignee`, `is_completed`, `due_date`).
- **`MediaPlayer` (`54px` docked footer):** Controlled player (`currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate`, `playbackMode`, `validatedMedia`, `mediaError`) with `1ms` seek bar precision, un-transitioned progress fill, `1x/1.25x/1.5x/2x` speed selector, `15s` rewind/forward, and honest media status (`"Audio recording"` / `"Video recording"` / `"Simulated playback — no recording attached"` / `"Simulated fallback"`).

---

## 2. Playback Controller & Active-Segment Synchronization (`Phase 15`)

- **`useMeetingPlayback` (`hooks/use-meeting-playback.ts`):** Single authoritative playback controller owning `currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate`, `playbackMode` (`"native" | "simulated"`), and `mediaError`.
  - **Simulated mode:** Uses `performance.now()` + `requestAnimationFrame` with float millisecond accumulation so speed changes (`1x`, `1.25x`, `1.5x`, `2x`) remain drift-resistant. Automatically stops at `durationMs`, restarts from `0` when `play()` is pressed at the end, handles zero-duration meetings safely, and cleans up frames on unmount or meeting switch (React Strict Mode safe).
  - **Native mode:** Validates `media_url` and `media_type` (`validateMediaSource`) before mounting `<audio>` or `<video>`. Uses the HTML5 media element as the authoritative clock via `loadedmetadata`, `timeupdate`, `seeking`, `seeked`, `play`, `pause`, `ended`, `ratechange`, and `error` events. Never runs the simulated RAF loop concurrently with native playback, and provides automatic + manual simulated fallback on loading/playback failures.
- **Active-Segment Selection (`utils/transcript-sync.ts`):** `findActiveTranscriptSegmentId` uses half-open interval semantics (`start_ms <= currentTimeMs < end_ms`), returning `null` during silent gaps or empty transcripts, picking the most recently started segment on overlaps, and breaking identical `start_ms` ties deterministically by lowest `id`.

---

## 3. Phase Boundaries & Known Differences

- **Reserved for Upcoming Phases:** In-transcript keyword search & match highlighting (Phase 16), persistent summary editing & action item CRUD/completion (Phase 17), meeting creation/upload/edit/delete & transcript editing (Phase 18).
- **Visual Adaptation:** Authenticated populated Notepad screenshots were unavailable; layout/typography follow Phase 10A KB references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_07.png`) adapted cleanly to both the authenticated dark theme and crisp light theme.
- **Segment-Level Sync:** Database transcripts store segment-level `start_ms`/`end_ms` timestamps (not word-level timestamps).
- **Previous Phase 13 Note:** Participant directory lookup and filtering continue to use normalized single-name substring matching without refactoring the per-meeting participant identity schema.

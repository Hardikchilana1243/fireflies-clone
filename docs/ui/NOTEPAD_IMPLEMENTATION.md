# Fireflies.ai Clone — Database-Backed Meeting Notepad (Phases 14–16)

Documents the standalone `/meetings/[meetingId]` Meeting Notepad workspace built against official Fireflies Notepad references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_04.png`, `search_05.png`, `search_07.png`) with dark-theme adaptation matching the authenticated Phase 12B palette.

---

## 1. Component Architecture (`frontend/src/features/notepad/`)

- **`MeetingNotepad`:** Orchestrates `useMeetingDetail(meetingId)` (`GET /api/v1/meetings/{id}` with `AbortSignal`, meeting-specific TanStack Query key), strict positive-integer ID validation, `NotepadLoadingState`, `404` Not Found / Backend Error + Retry states, panel expansion mode (`split | summary | transcript`), tool drawer state, shared `useMeetingPlayback` controller (`onSeek` and `onSeekAndPlay`), and `MeetingDetailsDrawer`.
- **`NotepadHeader` (`52px`):** Breadcrumb back button restoring the last `/meetings?...` filter/sort URL (`sessionStorage` key `ff:last-meetings-url`, fallback `/meetings`), meeting title, dropdown menu (`Meeting details`, `Copy meeting link`, disabled Phase 18 `Rename` / `Delete`), `Details` control, and `Share` placeholder + copy URL button.
- **`NotepadToolRail` (`48px`) & `NotepadToolDrawer`:** Left vertical icon rail (`Smart Search`, `Index`, `Soundbites`, `Comments`, `Bookmarks`). `Index` jumps directly to summary sections and switches to `Chapters` when selected; `Smart Search` displays real meeting participants and `key_topics`; `Soundbites`, `Comments`, and `Bookmarks` remain explicit optional placeholders.
- **`SummaryPanel` (`58%` default):** Fireflies General Summary hierarchy (`Notes` / `Chapters` segmented toggle, `Keywords`, `Overview`, safely parsed `Notes` supporting headings/lists/`**bold**`/`` `code` `` as pure React nodes with zero raw HTML or unsafe links, `Chapters`, read-only `Action items`), copy-summary action, honest `summary.source` badge (`seeded`, `heuristic`, `manual`), and Phase 17 `Edit`/`Regenerate` triggers.
- **`TranscriptPanel`, `TranscriptSegment` & `HighlightedText` (`42%` default):** Chronologically sorted (`start_ms, id`) speaker-labeled turns with square `Avatar`, speaker name, formatted `MM:SS`/`HH:MM:SS` timestamp buttons, text click/keyboard (`Enter`/`Space`) seeking (preserving text selection/copying via `window.getSelection()`), and inline Fireflies transcript search (`Search` icon toggle, auto-focused `SearchInput`, `^`/`v`/`Enter`/`Shift+Enter` navigation, truthful turn vs occurrence count badge, `Esc` dismissal + focus restoration).
- **`ChaptersPanel` & `ActionItemsSection`:** Timestamped chapter cards wired to shared `onSeek` (preserving play/pause state) and read-only persisted action items (`description`, `assignee`, `is_completed`, `due_date`).
- **`MediaPlayer` (`54px` docked footer):** Controlled player (`currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate`, `playbackMode`, `validatedMedia`, `mediaError`) with `1ms` seek bar precision, un-transitioned progress fill, `1x/1.25x/1.5x/2x` speed selector, `15s` rewind/forward, and honest media status (`"Audio recording"` / `"Video recording"` / `"Simulated playback — no recording attached"` / `"Simulated fallback"`).

---

## 2. Playback Controller & Active-Segment Synchronization (`Phase 15`)

- **`useMeetingPlayback` (`hooks/use-meeting-playback.ts`):** Single authoritative playback controller owning `currentTimeMs`, `durationMs`, `isPlaying`, `playbackRate`, `playbackMode` (`"native" | "simulated"`), and `mediaError`.
  - **Simulated mode:** Uses `performance.now()` + `requestAnimationFrame` with float millisecond accumulation so speed changes (`1x`, `1.25x`, `1.5x`, `2x`) remain drift-resistant. Automatically stops at `durationMs`, restarts from `0` when `play()` is pressed at the end, handles zero-duration meetings safely, and cleans up frames on unmount or meeting switch (React Strict Mode safe).
  - **Native mode:** Validates `media_url` and `media_type` (`validateMediaSource`) before mounting `<audio>` or `<video>`. Uses the HTML5 media element as the authoritative clock via `loadedmetadata`, `timeupdate`, `seeking`, `seeked`, `play`, `pause`, `ended`, `ratechange`, and `error` events. Never runs the simulated RAF loop concurrently with native playback, and provides automatic + manual simulated fallback on loading/playback failures.
- **Active-Segment Selection (`utils/transcript-sync.ts`):** `findActiveTranscriptSegmentId` uses half-open interval semantics (`start_ms <= currentTimeMs < end_ms`), returning `null` during silent gaps or empty transcripts, picking the most recently started segment on overlaps, and breaking identical `start_ms` ties deterministically by lowest `id`.

---

## 3. Within-Transcript Keyword Search & Highlighting (`Phase 16`)

- **Literal Matching Scope (`utils/transcript-search.ts`):** `searchTranscriptSegments` performs trimmed, case-insensitive, non-overlapping literal substring matching (`String.prototype.indexOf`) against each individual segment of the current `MeetingDetail` dataset — matching within individual transcript segments (not phrases spanning across separate segments), without throwing on regex-special characters, and keeping original capitalization and punctuation intact.
- **Safe React Highlighting (`components/highlighted-text.tsx`):** `HighlightedText` slices plain React text nodes and `<mark data-search-match="true">` elements without `dangerouslySetInnerHTML`. Three visual states remain distinct and legible in both Dark and Light themes: normal search match (`bg-ff-search-match-bg text-ff-search-match-ink`), currently selected search result (`border-ff-border-active bg-ff-brand-tint/45`), and active playback turn (`border-ff-brand bg-ff-active-bg text-ff-active-line`), including when a playing turn also contains highlighted search matches.
- **Playback & Auto-Follow Coordination:** Navigating matches (`^`/`v`, `Enter`/`Shift+Enter`) scrolls only `transcript-scroll-region` without altering play/pause state or triggering page scroll. Clicking a search result seeks to `start_ms` and starts/resumes playback via the shared `useMeetingPlayback` controller (`onSeekAndPlay`), while preserving search highlights and pausing playback auto-scroll until search closes. Closing search (`X` or `Esc`) restores focus to the toolbar Search trigger, restores the full chronological transcript, preserves `currentTimeMs` and `isPlaying`, and resumes synchronized active-segment scrolling.
- **Scoped Reset:** Switching meetings resets open search state, query string, and match index cleanly per `meetingId`.

---

## 4. Phase Boundaries & Known Differences

- **Reserved for Upcoming Phases:** Persistent summary editing & action item CRUD/completion (Phase 17), meeting creation/upload/edit/delete & transcript editing (Phase 18), and optional cross-meeting global transcript search.
- **Visual Adaptation:** Authenticated populated Notepad screenshots were unavailable; layout/typography follow Phase 10A KB references (`notepad_04.png`, `notepad_05.png`, `summaries_04.png`, `search_04.png`, `search_05.png`, `search_07.png`) adapted cleanly to both the authenticated dark theme and crisp light theme.
- **Segment-Level Sync & Search:** Database transcripts store segment-level `start_ms`/`end_ms` timestamps (not word-level timestamps).
- **Phase 22 Verification Note:** If a future attached native recording's HTML5 `el.duration` differs from persisted positive `duration_seconds`, explicit metadata duration alignment should be verified during the Phase 22 end-to-end regression pass.
- **Previous Phase 13 Note:** Participant directory lookup and filtering continue to use normalized single-name substring matching without refactoring the per-meeting participant identity schema.

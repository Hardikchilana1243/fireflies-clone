# Frontend Component Inventory & Backend Integration Mapping

This inventory defines the planned React/TypeScript components (`frontend/src/`) mapped directly to official Fireflies reference IDs (`FF-*`) and the Phase 9 FastAPI backend contracts (`docs/FRONTEND_API_CONTRACT.md`).

> **Status Note (Phase 10D Updated):** Section 1.5 shared UI primitives in `frontend/src/components/ui/` are implemented and documented in [SHARED_COMPONENTS.md](SHARED_COMPONENTS.md). Screen/feature components (Sections 1.1–1.4) remain specifications until Phases 11–19.

---

## 1. Component Inventory by Category

### 1.1 Workspace Shell (`src/components/layout/`, `src/features/workspace/`)
| Component | Responsibility | Official Reference |
| --- | --- | --- |
| `AppShell` | Root outer shell managing expanded sidebar vs icon rail, sticky `TopNavigation`, main scroll area, and `Sonner` toast portal. | `FF-LIB-01`, `FF-LIB-02` |
| `WorkspaceSidebar` | Collapsible navigation rail/drawer (`Meetings`, `Tasks`, `Settings`, plus explicitly badged placeholder links `Home`, `AskFred`, `AI Skills`, `Analytics`, `Voice Agents`, `Integrations`). | `FF-LIB-01`, `FF-LIB-02` |
| `TopNavigation` | Sticky `52px–56px` bar hosting breadcrumb/title, global search trigger (`Ctrl + K`), `+ Capture` CTA (`CreateMeetingDialog`), notification & profile menu placeholders. | `FF-LIB-01`, `FF-DETAIL-01` |
| `ProfileMenu` | Workspace/user avatar popover placeholder (`Default Workspace User`, quick links to Settings & API docs). | `FF-LIB-01`, `FF-SETTINGS-01` |
| `CaptureMenu` | Split dropdown CTA (`Capture v`): `Upload Transcript (.txt/.vtt)`, `Paste Transcript`, `New Manual Meeting`, plus disabled `Invite Notetaker Bot (Placeholder)` item. | `FF-LIB-01`, `FF-UPLOAD-01` |

### 1.2 Meetings Library (`src/features/meetings/`)
| Component | Responsibility | Official Reference |
| --- | --- | --- |
| `LibraryChannelRail` | Secondary Fireflies-style filter drawer (`All Meetings`, `Uploads`, `Manual`, `Seeded`) filtering library queries via `source` or client/API grouping. | `FF-LIB-02` |
| `MeetingSearch` | Instant title search input (`?search=`) + top-bar `Ctrl + K` command/search bar with clear (`×`) button. | `FF-FILTER-01` |
| `MeetingFilters` | Sort toggle (`newest` \| `oldest`) + two-pane `Filters` popover (`Participants`, `Date Range` presets + custom `date_from`/`date_to`) + active filter chips + `Clear All Filters`. | `FF-FILTER-01` |
| `DateGroup` | Chronological calendar date section header (`Tue, Jul 28`) grouping library rows cleanly. | `FF-LIB-02` |
| `MeetingsList` | Orchestrates loading skeletons, empty/filter-miss states, `DateGroup` rendering, and pagination controls (`page`, `page_size`, `total_pages`). | `FF-LIB-02` |
| `MeetingRow` | White bordered card showing avatar initial, meeting title, capture source icon, formatted date/time, duration (`tabular-nums`), `ParticipantAvatarGroup`, and hover-revealed `[...] [Details >]`. | `FF-LIB-02`, `FF-MENU-01` |
| `ParticipantAvatarGroup` | Overlapping square/rounded participant badges with `avatar_color`, hover tooltip names, and `+N` overflow badge. | `FF-LIB-02` + Assignment requirement |
| `MeetingActionsMenu` | Card `...` dropdown (`Open`, `Edit Metadata & Participants`, `Copy Summary`, divider, red `Delete`). | `FF-MENU-01` |
| `MeetingDetailsDrawer` | Right-side summary drawer opened by `Details >` showing description, overview snippet, source, duration, and participant list with roles/emails. | `FF-MENU-01` (`notebook_16.gif`) |

### 1.3 Meeting Detail / Notepad Workspace (`src/features/notepad/`, `transcript/`, `summary/`, `player/`)
| Component | Responsibility | Official Reference |
| --- | --- | --- |
| `MeetingHeader` | Sticky Notepad header (`#Meetings / <Title>` breadcrumb, `(⋯)` menu with Rename/Edit/Regenerate/Delete, `+ Add Task`, expand toggle). | `FF-DETAIL-01` |
| `MeetingToolSidebar` | Collapsible `48px` left icon rail + expandable `~270px` drawer (`Transcript Search`, `Chapters Index`, `Summary Outline`, `Tasks`). | `FF-DETAIL-01`, `FF-TRANSCRIPT-01` |
| `SummaryPanel` | Left Notepad panel hosting `[Notes \| Chapters]` switch, `[⛶]` maximize toggle, header metadata, `KeyTopicList`, overview, sanitized Markdown notes + inline editor, `ChapterList`, and `ActionItemList`. | `FF-DETAIL-01`, `FF-SUMMARY-01` |
| `KeyTopicList` | Topic keyword pills (`#F3F4F6`) + inline/popover topic add, rename, and delete controls. | `FF-SUMMARY-01` |
| `ChapterList` | Timestamped chronological chapters (`start_ms` clickable seek links) + add/edit/delete chapter controls. | `FF-SUMMARY-01` |
| `ActionItemList` | Checklist of tasks with completion checkbox, inline description edit, same-meeting assignee selector, `due_date` picker, delete button, and `+ Add Action Item` form. | `FF-SUMMARY-01` |
| `TranscriptPanel` | Right Notepad panel hosting `Transcript` tab, inline `Edit` toggle, `TranscriptSearch`, scrollable `TranscriptSegment` list, `+ Add Segment` trigger, and floating `^ Sync with audio` pill. | `FF-TRANSCRIPT-01` |
| `TranscriptSearch` | Keyword filter bar with highlighted match count (`1/6`), prev/next jump buttons, and `×` reset. | `FF-TRANSCRIPT-01` (`search_04.png`) |
| `TranscriptSegment` | Speaker color badge, speaker name, clickable `start_ms` timestamp link, plain-text utterance (with highlighted active sentence `#C11574` / `#FFFAEA` & search matches), and inline edit form. | `FF-TRANSCRIPT-01` |
| `MediaPlayer` | Docked `54px` bottom bar managing HTML5 `<audio>`/`<video>` playback when `media_url != null` AND deterministic `requestAnimationFrame`/interval simulated clock when `media_url === null`. | `FF-PLAYER-01` |
| `PlaybackControls` | Top-edge clickable seek progress bar (`#6938EF`), time readout (`mm:ss / mm:ss`), speed selector (`0.75x–2x`), skip `-10s`/`+10s`, purple circular Play/Pause (`Space` tooltip), and mode indicator. | `FF-PLAYER-01` |

### 1.4 Forms & Modals (`src/features/modals/`)
| Component | Responsibility | Official Reference |
| --- | --- | --- |
| `CreateMeetingDialog` | Unified creation dialog with tabs for File Upload (`FF-UPLOAD-01`), Paste Transcript, and Manual Metadata Form. | `FF-UPLOAD-01` `[Assignment adaptation]` |
| `TranscriptUploadDropzone` | Dashed purple drag-and-drop / `Browse Files` area enforcing client `.txt`/`.vtt` and `<= 2 MB` pre-checks before `multipart/form-data` submit. | `FF-UPLOAD-01` |
| `PasteTranscriptForm` | Metadata fields + monospace/sans transcript textarea with live format hints (`[00:00] Speaker: Text`). | `[Assignment adaptation]` |
| `EditMeetingDialog` | Edit meeting title, date, duration, description, `media_url`, `media_type`, and declarative participant add/update/remove rows. | `FF-MENU-01`, `FF-DETAIL-01` |
| `DeleteMeetingDialog` | Destructive confirmation modal (`#B73026`) summarizing cascade deletion scope. | `FF-MENU-01` (`notebook_23.gif`) |
| `EditActionItemDialog` | Optional detailed modal (complementing inline editing) for description, assignee, and due date. | `[Assignment adaptation]` |
| `RegenerateSummaryDialog` | Confirmation modal calling `POST /intelligence/regenerate` (`confirm_overwrite: true`, optional `include_new_action_items`). | `FF-SUMMARY-01` (`summaries_16.gif`) |

### 1.5 Shared UI Primitives (`frontend/src/components/ui/` — Implemented in Phase 10D)
`Button`, `IconButton`, `Input`, `Textarea`, `FieldLabel`, `FieldError`, `SearchInput`, `Checkbox`, `Avatar`, `AvatarGroup`, `Badge`, `FilterChip`, `Tooltip` (`TooltipProvider`), `DropdownMenu`, `Popover`, `Dialog`, `ConfirmDialog`, `Drawer` (modal + non-modal), `Tabs` (`underline` & `segmented`), `AppToaster`/`notify` (`Sonner`), `Skeleton` (`MeetingRowSkeleton`, `TranscriptSegmentSkeleton`, `SummarySkeleton`), `EmptyState`, `ErrorState` (see [SHARED_COMPONENTS.md](SHARED_COMPONENTS.md)).

---

## 2. Backend API-to-UI Integration Mapping

| Mandatory Workflow | Endpoint | Request Data | Response Data | Loading / Success / Empty / Error States | Cache Invalidation |
| --- | --- | --- | --- | --- | --- |
| **Meetings Library, Search, Filter & Sort** | `GET /api/v1/meetings` | Query: `search`, `participant`, `date_from`, `date_to`, `sort`, `page`, `page_size` | `MeetingListResponse` (`items`, `total`, `page`, `page_size`, `total_pages`) | Skeleton rows -> Date-grouped cards -> Clean "No meetings match" empty state with `Clear filters` -> Inline retry banner on network/422 error | Key: `["meetings", filters]` |
| **Meeting Detail Workspace** | `GET /api/v1/meetings/{id}` | Path: `meeting_id` | `MeetingDetail` (participants, segments, summary, tasks, chapters, topics) | Full workspace skeleton -> Split Notepad view -> 404 Back-to-Library card -> Retry error state | Key: `["meeting", id]` |
| **Create Manual Meeting** | `POST /api/v1/meetings` | `title`, `meeting_date`, `duration_seconds`, `description?`, `media_url?`, `media_type?`, `participants[]` | `201` `MeetingDetail` | Submit spinner -> Success toast + navigate `/meetings/{id}` -> Field-level 422 errors | Invalidate `["meetings"]`; prime `["meeting", id]` |
| **Paste Transcript Import** | `POST /api/v1/meetings/import/text` | `title`, `meeting_date`, `description?`, `transcript_text` | `201` `MeetingDetail` with generated intelligence | Importing progress indicator -> Toast + navigate `/meetings/{id}` -> Inline 413/422 validation banner | Invalidate `["meetings"]`; prime `["meeting", id]` |
| **Upload TXT/VTT Transcript** | `POST /api/v1/meetings/import/file` | `FormData`: `title`, `meeting_date`, `description?`, `file` | `201` `MeetingDetail` with generated intelligence | Uploading spinner -> Toast + navigate `/meetings/{id}` -> Clear 413 (>2 MB / >3 MB), 415 (binary/ext), 422 (UTF-8/parse) messages | Invalidate `["meetings"]`; prime `["meeting", id]` |
| **Edit Metadata & Participants** | `PATCH /api/v1/meetings/{id}` | Partial `title`, `description`, `meeting_date`, `duration_seconds`, `media_url`, `media_type`, `participants[]` | `200` `MeetingDetail` | Saving button spinner -> Success toast + close dialog -> `409` banner if removing transcript speaker or shrinking duration below segment | Invalidate `["meetings"]`, `["meeting", id]`, `["transcript", id]`, `["action-items", id]` |
| **Delete Meeting** | `DELETE /api/v1/meetings/{id}` | Path: `meeting_id` | `204 No Content` | Disabled red Delete button + spinner -> Toast + redirect `/` -> Error toast on failure | Remove `["meeting", id]`, invalidate `["meetings"]` |
| **Transcript Search & Segment CRUD** | `GET/POST /meetings/{id}/transcript`, `PATCH/DELETE /meetings/{id}/transcript/{segId}` | Query `search`; body `participant_id`, `start_ms`, `end_ms`, `text` | `TranscriptSegment[]` / `TranscriptSegment` / `204` | Subtle inline saving state -> Immediate update + toast -> Empty transcript state -> 409/422 inline validation (duration/speaker) | Invalidate `["meeting", id]`, `["transcript", id]` |
| **Summary View & Manual Edit** | `GET/PATCH /meetings/{id}/summary` | `{ overview?, notes? }` | `MeetingSummary` (`source: "manual"`) | Save spinner -> `manual` badge + toast -> "No summary yet — Edit or Regenerate" empty card -> 422 inline error | Invalidate `["meeting", id]` |
| **Topics & Chapters Management** | `GET/POST/PATCH/DELETE /meetings/{id}/topics`, `.../chapters` | Topic (`name`, `description?`, `position?`); Chapter (`title`, `description?`, `start_ms`, `end_ms?`) | `KeyTopic` / `MeetingChapter` / `204` | Inline spinner -> Updated chips/chapter list -> Empty prompt -> 409 duplicate topic / 422 duration bounds | Invalidate `["meeting", id]` |
| **Regenerate Intelligence** | `POST /meetings/{id}/intelligence/regenerate` | `{ confirm_overwrite: true, include_new_action_items }` | `200` `MeetingDetail` | Generating spinner -> Summary/topics/chapters refreshed + action items preserved toast -> 409/422 alert | Set/invalidate `["meeting", id]` |
| **Action Items Lifecycle & Tasks Page** | `GET/POST /meetings/{id}/action-items`, `GET/PATCH/DELETE /action-items/{taskId}` | Filter `?status=&assignee_id=`; body `description`, `assignee_id?`, `due_date?`, `is_completed?` | `ActionItem[]` / `ActionItem` / `204` | Optimistic checkbox state with rollback on error -> Toast -> "No action items yet" empty box -> 409 cross-meeting assignee / 422 blank description | Invalidate `["meeting", id]`, `["action-items", id]` |

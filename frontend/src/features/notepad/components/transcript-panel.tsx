"use client";

import * as React from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  LocateFixed,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type Participant,
  type TranscriptSegment as TranscriptSegmentType,
} from "@/lib/api";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  FieldError,
  FieldLabel,
  IconButton,
  Input,
  SearchInput,
  Textarea,
  Tooltip,
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  useCreateTranscriptSegmentMutation,
  useDeleteTranscriptSegmentMutation,
  useUpdateTranscriptSegmentMutation,
} from "@/features/meetings/hooks/use-meeting-mutations";
import {
  formatTimestampInputMs,
  formatTimestampMs,
  parseTimestampInputToMs,
} from "../utils/format-timestamp";
import { searchTranscriptSegments } from "../utils/transcript-search";
import { sortTranscriptSegments } from "../utils/transcript-sync";
import { TranscriptSegment } from "./transcript-segment";

interface SegmentDraftState {
  mode: "add" | "edit";
  segmentId: number | null;
  participantId: number;
  startInput: string;
  endInput: string;
  text: string;
  initialParticipantId: number;
  initialStartInput: string;
  initialEndInput: string;
  initialText: string;
}

export interface TranscriptPanelProps {
  meetingId: number;
  durationSeconds: number;
  participants: Participant[];
  segments: TranscriptSegmentType[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSeek?: (startMs: number) => void;
  onSeekAndPlay?: (startMs: number) => void;
  onPausePlayback?: () => void;
  onOpenEditMeeting?: () => void;
  onRequestRegenerate?: () => void;
  activeSegmentId?: number | null;
  initialSearchQuery?: string | null;
}

/** Reference-matched Fireflies right-side Transcript panel (`notepad_05.png`, `search_04.png`, `search_07.png`) with persistent segment editing. */
export function TranscriptPanel({
  meetingId,
  durationSeconds,
  participants,
  segments,
  isExpanded,
  onToggleExpand,
  onSeek,
  onSeekAndPlay,
  onPausePlayback,
  onOpenEditMeeting,
  onRequestRegenerate,
  activeSegmentId = null,
  initialSearchQuery = null,
}: TranscriptPanelProps) {
  const orderedSegments = React.useMemo(
    () => sortTranscriptSegments(segments),
    [segments]
  );

  const createSegmentMutation = useCreateTranscriptSegmentMutation(meetingId);
  const updateSegmentMutation = useUpdateTranscriptSegmentMutation(meetingId);
  const deleteSegmentMutation = useDeleteTranscriptSegmentMutation(meetingId);
  const isSegmentSaving =
    createSegmentMutation.isPending || updateSegmentMutation.isPending;

  const normalizedInitialSearch = initialSearchQuery?.trim() ?? "";
  const searchResetKey = `${meetingId}:${normalizedInitialSearch}`;

  // Scoped per-meeting search & edit state (reset cleanly without effect cascades when meeting or deep-link changes)
  const [trackedSearchKey, setTrackedSearchKey] = React.useState(searchResetKey);
  const [trackedMeetingId, setTrackedMeetingId] = React.useState(meetingId);
  const [isSearchOpen, setIsSearchOpen] = React.useState(
    Boolean(normalizedInitialSearch)
  );
  const [searchQuery, setSearchQuery] = React.useState(normalizedInitialSearch);
  const [selectedMatchIndex, setSelectedMatchIndex] = React.useState(0);
  const [isEditingTranscript, setIsEditingTranscript] = React.useState(false);
  const [hasRecentTranscriptEdit, setHasRecentTranscriptEdit] = React.useState(false);
  const [segmentDraft, setSegmentDraft] = React.useState<SegmentDraftState | null>(
    null
  );
  const [draftValidationError, setDraftValidationError] = React.useState<
    string | null
  >(null);
  const [draftSubmitError, setDraftSubmitError] = React.useState<string | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] =
    React.useState<TranscriptSegmentType | null>(null);
  const [pendingDiscardAction, setPendingDiscardAction] = React.useState<
    (() => void) | null
  >(null);

  if (trackedSearchKey !== searchResetKey) {
    setTrackedSearchKey(searchResetKey);
    setIsSearchOpen(Boolean(normalizedInitialSearch));
    setSearchQuery(normalizedInitialSearch);
    setSelectedMatchIndex(0);
  }

  if (trackedMeetingId !== meetingId) {
    setTrackedMeetingId(meetingId);
    setIsEditingTranscript(false);
    setHasRecentTranscriptEdit(false);
    setSegmentDraft(null);
    setDraftValidationError(null);
    setDraftSubmitError(null);
    setDeleteTarget(null);
    setPendingDiscardAction(null);
  }

  const isDraftDirty = Boolean(
    segmentDraft &&
      (segmentDraft.participantId !== segmentDraft.initialParticipantId ||
        segmentDraft.startInput !== segmentDraft.initialStartInput ||
        segmentDraft.endInput !== segmentDraft.initialEndInput ||
        segmentDraft.text !== segmentDraft.initialText)
  );

  const searchResult = React.useMemo(
    () => searchTranscriptSegments(orderedSegments, searchQuery),
    [orderedSegments, searchQuery]
  );

  const isSearchFiltering = isSearchOpen && searchResult.isActiveQuery;
  const safeSelectedMatchIndex =
    searchResult.matchingTurnCount > 0
      ? Math.min(selectedMatchIndex, searchResult.matchingTurnCount - 1)
      : 0;
  const selectedMatch =
    isSearchFiltering && searchResult.matchingTurnCount > 0
      ? searchResult.matches[safeSelectedMatchIndex]
      : null;

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const searchButtonRef = React.useRef<HTMLButtonElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [isFollowingPlayback, setIsFollowingPlayback] = React.useState(true);
  const lastScrolledSegmentIdRef = React.useRef<number | null>(null);

  const scrollSegmentIntoView = React.useCallback(
    (segmentId: number, force = false) => {
      const container = scrollRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(
        `[data-segment-id="${segmentId}"]`
      );
      if (!target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const margin = 12;
      const isVisible =
        targetRect.top >= containerRect.top + margin &&
        targetRect.bottom <= containerRect.bottom - margin;

      if (!force && isVisible) {
        return;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const offsetTop =
        targetRect.top -
        containerRect.top +
        container.scrollTop -
        container.clientHeight / 3;

      container.scrollTo({
        top: Math.max(0, offsetTop),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    []
  );

  React.useEffect(() => {
    if (!isSearchOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isSearchOpen]);

  React.useEffect(() => {
    if (isSearchFiltering || isEditingTranscript) return;
    if (activeSegmentId === null) {
      lastScrolledSegmentIdRef.current = null;
      return;
    }
    if (!isFollowingPlayback) return;
    if (lastScrolledSegmentIdRef.current === activeSegmentId) return;

    lastScrolledSegmentIdRef.current = activeSegmentId;
    scrollSegmentIntoView(activeSegmentId);
  }, [
    activeSegmentId,
    isFollowingPlayback,
    isSearchFiltering,
    isEditingTranscript,
    scrollSegmentIntoView,
  ]);

  React.useEffect(() => {
    if (isSearchFiltering) {
      if (selectedMatch) {
        scrollSegmentIntoView(selectedMatch.segment.id, true);
      }
      return;
    }
    if (activeSegmentId !== null && isFollowingPlayback) {
      scrollSegmentIntoView(activeSegmentId, true);
    }
  }, [isExpanded]); // eslint-disable-line react-hooks/exhaustive-deps

  const runWithUnsavedGuard = (action: () => void) => {
    if (isDraftDirty) {
      setPendingDiscardAction(() => action);
      return;
    }
    action();
  };

  const handleOpenSearch = () => {
    runWithUnsavedGuard(() => {
      setSegmentDraft(null);
      setIsEditingTranscript(false);
      setIsSearchOpen(true);
    });
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSelectedMatchIndex(0);
    setIsFollowingPlayback(true);
    lastScrolledSegmentIdRef.current = null;

    window.requestAnimationFrame(() => {
      searchButtonRef.current?.focus();
      if (activeSegmentId !== null) {
        lastScrolledSegmentIdRef.current = activeSegmentId;
        scrollSegmentIntoView(activeSegmentId, true);
      }
    });
  };

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      handleCloseSearch();
    } else {
      handleOpenSearch();
    }
  };

  const handleToggleEditMode = () => {
    if (isEditingTranscript) {
      runWithUnsavedGuard(() => {
        setSegmentDraft(null);
        setDraftValidationError(null);
        setDraftSubmitError(null);
        setIsEditingTranscript(false);
      });
      return;
    }

    onPausePlayback?.();
    setIsSearchOpen(false);
    setSearchQuery("");
    setSelectedMatchIndex(0);
    setIsEditingTranscript(true);
  };

  const openAddSegmentForm = () => {
    const startAction = () => {
      const defaultParticipantId = participants[0]?.id ?? 0;
      const lastSeg = orderedSegments[orderedSegments.length - 1];
      const maxMs = Math.max(0, durationSeconds * 1000);
      const suggestedStartMs = lastSeg
        ? Math.min(lastSeg.end_ms, Math.max(0, maxMs - 1000))
        : 0;
      const suggestedEndMs =
        maxMs > suggestedStartMs
          ? Math.min(maxMs, suggestedStartMs + 5000)
          : suggestedStartMs + 5000;

      const startStr = formatTimestampInputMs(suggestedStartMs);
      const endStr = formatTimestampInputMs(suggestedEndMs);

      setDraftValidationError(null);
      setDraftSubmitError(null);
      setSegmentDraft({
        mode: "add",
        segmentId: null,
        participantId: defaultParticipantId,
        startInput: startStr,
        endInput: endStr,
        text: "",
        initialParticipantId: defaultParticipantId,
        initialStartInput: startStr,
        initialEndInput: endStr,
        initialText: "",
      });
    };

    runWithUnsavedGuard(startAction);
  };

  const openEditSegmentForm = (segment: TranscriptSegmentType) => {
    const startAction = () => {
      const startStr = formatTimestampInputMs(segment.start_ms);
      const endStr = formatTimestampInputMs(segment.end_ms);
      setDraftValidationError(null);
      setDraftSubmitError(null);
      setSegmentDraft({
        mode: "edit",
        segmentId: segment.id,
        participantId: segment.participant_id,
        startInput: startStr,
        endInput: endStr,
        text: segment.text,
        initialParticipantId: segment.participant_id,
        initialStartInput: startStr,
        initialEndInput: endStr,
        initialText: segment.text,
      });
    };

    runWithUnsavedGuard(startAction);
  };

  const handleSaveSegmentDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!segmentDraft) return;
    setDraftValidationError(null);
    setDraftSubmitError(null);

    if (segmentDraft.participantId <= 0) {
      setDraftValidationError(
        "Select a speaker from the meeting's participants (add one via Edit meeting first if empty)."
      );
      return;
    }

    const startMs = parseTimestampInputToMs(segmentDraft.startInput);
    const endMs = parseTimestampInputToMs(segmentDraft.endInput);
    if (startMs === null || startMs < 0) {
      setDraftValidationError(
        "Enter a valid start timestamp (e.g. 00:12 or 12.5)."
      );
      return;
    }
    if (endMs === null || endMs <= startMs) {
      setDraftValidationError("End timestamp must be greater than start timestamp.");
      return;
    }

    const maxDurationMs = Math.max(0, durationSeconds * 1000);
    if (endMs > maxDurationMs) {
      setDraftValidationError(
        `End timestamp (${formatTimestampMs(endMs)}) exceeds meeting duration (${formatTimestampMs(maxDurationMs)}). Increase meeting duration in Edit meeting first.`
      );
      return;
    }

    const cleanText = segmentDraft.text.trim();
    if (!cleanText) {
      setDraftValidationError("Transcript text must not be empty.");
      return;
    }
    if (cleanText.length > 20_000) {
      setDraftValidationError("Transcript segment text must be at most 20,000 characters.");
      return;
    }

    try {
      if (segmentDraft.mode === "add") {
        await createSegmentMutation.mutateAsync({
          participant_id: segmentDraft.participantId,
          start_ms: startMs,
          end_ms: endMs,
          text: cleanText,
        });
        notify.success("Transcript segment added");
      } else if (segmentDraft.segmentId !== null) {
        await updateSegmentMutation.mutateAsync({
          segmentId: segmentDraft.segmentId,
          payload: {
            participant_id: segmentDraft.participantId,
            start_ms: startMs,
            end_ms: endMs,
            text: cleanText,
          },
        });
        notify.success("Transcript segment saved");
      }
      setHasRecentTranscriptEdit(true);
      setSegmentDraft(null);
    } catch (err) {
      const msg = getUserFriendlyErrorMessage(err);
      setDraftSubmitError(msg);
      notify.error("Could not save transcript segment", { description: msg });
    }
  };

  const handleConfirmDeleteSegment = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSegmentMutation.mutateAsync(deleteTarget.id);
      if (segmentDraft?.segmentId === deleteTarget.id) {
        setSegmentDraft(null);
      }
      setDeleteTarget(null);
      setHasRecentTranscriptEdit(true);
      notify.success("Transcript segment deleted");
    } catch (err) {
      notify.error("Could not delete transcript segment", {
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  const handleQueryChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    setSelectedMatchIndex(0);

    const preview = searchTranscriptSegments(orderedSegments, nextQuery);
    if (preview.matches.length > 0) {
      window.requestAnimationFrame(() => {
        scrollSegmentIntoView(preview.matches[0].segment.id);
      });
    }
  };

  const navigateMatch = (direction: 1 | -1) => {
    const count = searchResult.matchingTurnCount;
    if (count === 0) return;
    const nextIndex = (safeSelectedMatchIndex + direction + count) % count;
    setSelectedMatchIndex(nextIndex);
    const targetSegmentId = searchResult.matches[nextIndex]?.segment.id;
    if (targetSegmentId !== undefined) {
      window.requestAnimationFrame(() => {
        scrollSegmentIntoView(targetSegmentId);
      });
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      handleCloseSearch();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (searchResult.matchingTurnCount > 0) {
        navigateMatch(event.shiftKey ? -1 : 1);
      }
    }
  };

  const handleUserScrollIntent = () => {
    if (
      !isSearchFiltering &&
      !isEditingTranscript &&
      activeSegmentId !== null &&
      isFollowingPlayback
    ) {
      setIsFollowingPlayback(false);
    }
  };

  const handleResumeFollow = () => {
    setIsFollowingPlayback(true);
    if (activeSegmentId !== null) {
      lastScrolledSegmentIdRef.current = activeSegmentId;
      scrollSegmentIntoView(activeSegmentId, true);
    }
  };

  const handleNormalSegmentSeek = (startMs: number) => {
    setIsFollowingPlayback(true);
    onSeek?.(startMs);
  };

  const handleSearchResultSeek = (index: number, startMs: number) => {
    setSelectedMatchIndex(index);
    if (onSeekAndPlay) {
      onSeekAndPlay(startMs);
    } else {
      onSeek?.(startMs);
    }
  };

  const matchCounterText =
    searchResult.matchingTurnCount === 0
      ? "0 matches"
      : searchResult.totalOccurrenceCount > searchResult.matchingTurnCount
        ? `${safeSelectedMatchIndex + 1}/${searchResult.matchingTurnCount} (${searchResult.totalOccurrenceCount} hits)`
        : `${safeSelectedMatchIndex + 1}/${searchResult.matchingTurnCount}`;

  const renderSegmentDraftForm = (keyId: string) => {
    if (!segmentDraft) return null;
    return (
      <form
        key={keyId}
        onSubmit={handleSaveSegmentDraft}
        data-testid="transcript-segment-form"
        className="space-y-3 rounded-ff-md border border-ff-border-active/70 bg-ff-subcard p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[12px] font-semibold text-ff-heading">
            {segmentDraft.mode === "add"
              ? "Add transcript turn"
              : "Edit transcript turn"}
          </h3>
          <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
            Max duration: {formatTimestampMs(Math.max(0, durationSeconds * 1000))}
          </span>
        </div>

        {participants.length === 0 ? (
          <div className="rounded-ff-sm border border-ff-warning/40 bg-ff-warning-tint px-3 py-2 text-[12px] text-ff-heading">
            <span>This meeting has no participants yet. </span>
            {onOpenEditMeeting ? (
              <button
                type="button"
                onClick={onOpenEditMeeting}
                className="font-medium text-ff-brand-ink underline"
              >
                Add participants in Edit meeting
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <FieldLabel htmlFor="seg-speaker" required>
              Speaker
            </FieldLabel>
            <select
              id="seg-speaker"
              value={segmentDraft.participantId || ""}
              disabled={isSegmentSaving || participants.length === 0}
              onChange={(e) =>
                setSegmentDraft((prev) =>
                  prev
                    ? { ...prev, participantId: Number(e.target.value) }
                    : prev
                )
              }
              className="mt-1 h-[var(--ff-input-height)] w-full rounded-ff-sm border border-ff-border bg-ff-input px-2.5 text-[12px] text-ff-heading"
            >
              {participants.length === 0 ? (
                <option value="">No participants</option>
              ) : (
                participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="seg-start" required>
              Start (MM:SS)
            </FieldLabel>
            <Input
              id="seg-start"
              value={segmentDraft.startInput}
              disabled={isSegmentSaving}
              onChange={(e) => {
                setSegmentDraft((prev) =>
                  prev ? { ...prev, startInput: e.target.value } : prev
                );
                if (draftValidationError) setDraftValidationError(null);
              }}
              placeholder="00:05"
              className="mt-1 ff-tabular-time"
            />
          </div>

          <div>
            <FieldLabel htmlFor="seg-end" required>
              End (MM:SS)
            </FieldLabel>
            <Input
              id="seg-end"
              value={segmentDraft.endInput}
              disabled={isSegmentSaving}
              onChange={(e) => {
                setSegmentDraft((prev) =>
                  prev ? { ...prev, endInput: e.target.value } : prev
                );
                if (draftValidationError) setDraftValidationError(null);
              }}
              placeholder="00:15"
              className="mt-1 ff-tabular-time"
            />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="seg-text" required>
            Dialogue text
          </FieldLabel>
          <Textarea
            id="seg-text"
            rows={3}
            value={segmentDraft.text}
            disabled={isSegmentSaving}
            onChange={(e) => {
              setSegmentDraft((prev) =>
                prev ? { ...prev, text: e.target.value } : prev
              );
              if (draftValidationError) setDraftValidationError(null);
            }}
            placeholder="Spoken transcript line..."
            className="mt-1 text-[13px]"
          />
        </div>

        <FieldError message={draftValidationError} />

        {draftSubmitError ? (
          <div
            role="alert"
            className="rounded-ff-sm border border-ff-danger/35 bg-ff-danger-tint px-3 py-2 text-[12px] text-ff-danger"
          >
            {draftSubmitError}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSegmentSaving}
            onClick={() =>
              runWithUnsavedGuard(() => {
                setSegmentDraft(null);
                setDraftValidationError(null);
                setDraftSubmitError(null);
              })
            }
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={isSegmentSaving}
            disabled={isSegmentSaving}
          >
            {segmentDraft.mode === "add" ? "Add segment" : "Save segment"}
          </Button>
        </div>
      </form>
    );
  };

  return (
    <section
      aria-label="Meeting transcript"
      className="relative flex h-full min-w-0 flex-col bg-ff-surface"
    >
      {/* Transcript Toolbar Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-ff-border px-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[13px] font-semibold text-ff-heading">Transcript</h2>
          <span className="text-[11px] text-ff-ink-muted ff-tabular-time">
            {orderedSegments.length} {orderedSegments.length === 1 ? "turn" : "turns"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {!isSearchFiltering &&
          !isEditingTranscript &&
          !isFollowingPlayback &&
          activeSegmentId !== null ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<LocateFixed className="h-3 w-3" />}
              onClick={handleResumeFollow}
              className="h-7 px-2 text-[11px]"
            >
              Follow playback
            </Button>
          ) : null}

          {isEditingTranscript ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Plus className="h-3 w-3" />}
              onClick={openAddSegmentForm}
              className="h-7 px-2 text-[11px]"
            >
              Add turn
            </Button>
          ) : null}

          <Tooltip
            content={isSearchOpen ? "Close transcript search" : "Search transcript"}
            side="bottom"
          >
            <IconButton
              ref={searchButtonRef}
              aria-label={isSearchOpen ? "Close transcript search" : "Search transcript"}
              aria-expanded={isSearchOpen}
              aria-controls="transcript-search-bar"
              variant="ghost"
              size="sm"
              onClick={handleToggleSearch}
              className={cn(
                isSearchOpen &&
                  "bg-ff-brand-tint text-ff-brand-ink hover:bg-ff-brand-tint-hover"
              )}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip
            content={isEditingTranscript ? "Done editing transcript" : "Edit transcript"}
            side="bottom"
          >
            <IconButton
              aria-label={
                isEditingTranscript ? "Done editing transcript" : "Edit transcript"
              }
              aria-pressed={isEditingTranscript}
              variant="ghost"
              size="sm"
              onClick={handleToggleEditMode}
              className={cn(
                isEditingTranscript &&
                  "bg-ff-brand-tint text-ff-brand-ink hover:bg-ff-brand-tint-hover"
              )}
            >
              {isEditingTranscript ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </IconButton>
          </Tooltip>

          <Tooltip
            content={isExpanded ? "Restore split view" : "Expand transcript"}
            side="bottom"
          >
            <IconButton
              aria-label={isExpanded ? "Restore split view" : "Expand transcript panel"}
              variant="ghost"
              size="sm"
              onClick={onToggleExpand}
            >
              {isExpanded ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* Transcript Edit Banner & Regeneration Reminder */}
      {isEditingTranscript || hasRecentTranscriptEdit ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ff-border bg-ff-subcard px-4 py-2 text-[11px] text-ff-ink-secondary">
          <span>
            {isEditingTranscript
              ? "Editing persisted segments in SQLite (playback paused; summary & tasks remain untouched)."
              : "Transcript updated. Regenerate summary if you want fresh AI notes from the revised transcript."}
          </span>
          <div className="flex items-center gap-2">
            {onRequestRegenerate ? (
              <button
                type="button"
                onClick={onRequestRegenerate}
                className="inline-flex items-center gap-1 font-medium text-ff-brand-ink hover:underline"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Regenerate summary
              </button>
            ) : null}
            {!isEditingTranscript ? (
              <button
                type="button"
                aria-label="Dismiss transcript update reminder"
                onClick={() => setHasRecentTranscriptEdit(false)}
                className="text-ff-ink-muted hover:text-ff-heading"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Inline Reference-Matched Transcript Search Bar (`search_04.png`, `search_07.png`) */}
      {isSearchOpen ? (
        <div
          id="transcript-search-bar"
          role="search"
          aria-label="Search within meeting transcript"
          className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ff-border bg-ff-surface px-3 py-2 lg:px-4"
        >
          <SearchInput
            ref={searchInputRef}
            value={searchQuery}
            onValueChange={handleQueryChange}
            onClear={() => handleQueryChange("")}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search Transcript"
            aria-label="Search transcript keywords or phrases"
            containerClassName="min-w-0 flex-1"
            className="h-8 text-[12px]"
          />

          <div className="flex shrink-0 items-center gap-1">
            {searchResult.isActiveQuery ? (
              <>
                <span
                  data-testid="transcript-search-count"
                  aria-live="polite"
                  title={
                    searchResult.matchingTurnCount > 0
                      ? `Result ${safeSelectedMatchIndex + 1} of ${searchResult.matchingTurnCount} matching turns (${searchResult.totalOccurrenceCount} keyword occurrences)`
                      : "No matching transcript turns"
                  }
                  className="px-1.5 text-[11px] font-medium text-ff-ink-muted ff-tabular-time"
                >
                  {matchCounterText}
                </span>

                <Tooltip content="Previous match (Shift+Enter)" side="bottom">
                  <IconButton
                    aria-label="Previous search match"
                    variant="ghost"
                    size="sm"
                    disabled={searchResult.matchingTurnCount <= 1}
                    onClick={() => navigateMatch(-1)}
                    className="h-7 w-7"
                  >
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                </Tooltip>

                <Tooltip content="Next match (Enter)" side="bottom">
                  <IconButton
                    aria-label="Next search match"
                    variant="ghost"
                    size="sm"
                    disabled={searchResult.matchingTurnCount <= 1}
                    onClick={() => navigateMatch(1)}
                    className="h-7 w-7"
                  >
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </IconButton>
                </Tooltip>
              </>
            ) : null}

            <Tooltip content="Close search (Esc)" side="bottom">
              <IconButton
                aria-label="Close transcript search"
                variant="ghost"
                size="sm"
                onClick={handleCloseSearch}
                className="h-7 w-7"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      ) : null}

      {/* Scrollable Transcript Turns / Search Results / Add-Edit Draft */}
      <div
        ref={scrollRef}
        data-testid="transcript-scroll-region"
        onWheel={handleUserScrollIntent}
        onTouchMove={handleUserScrollIntent}
        className="ff-scroll-region flex-1 space-y-3 px-3 py-3 lg:px-4 lg:py-4"
      >
        {isEditingTranscript && segmentDraft?.mode === "add"
          ? renderSegmentDraftForm("add-segment")
          : null}

        {orderedSegments.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No transcript segments yet"
            description="This meeting currently has no persisted speaker-labeled transcript turns."
            action={
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  onPausePlayback?.();
                  setIsEditingTranscript(true);
                  openAddSegmentForm();
                }}
              >
                Add first transcript turn
              </Button>
            }
          />
        ) : isSearchFiltering ? (
          searchResult.matchingTurnCount === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching transcript segments"
              description={`No turns in this meeting contain "${searchResult.normalizedQuery}". Matching checks within individual transcript turns.`}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    handleQueryChange("");
                    searchInputRef.current?.focus();
                  }}
                >
                  Clear search
                </Button>
              }
            />
          ) : (
            <div className="space-y-1.5" data-testid="transcript-search-results">
              {searchResult.matches.map((match, index) => (
                <TranscriptSegment
                  key={match.segment.id}
                  segment={match.segment}
                  isActive={activeSegmentId === match.segment.id}
                  highlightRanges={match.ranges}
                  isSelectedSearchResult={index === safeSelectedMatchIndex}
                  onSeek={(startMs) => handleSearchResultSeek(index, startMs)}
                />
              ))}
            </div>
          )
        ) : (
          <div className="space-y-1.5" data-testid="transcript-full-list">
            {orderedSegments.map((segment) =>
              isEditingTranscript &&
              segmentDraft?.mode === "edit" &&
              segmentDraft.segmentId === segment.id ? (
                renderSegmentDraftForm(`edit-${segment.id}`)
              ) : (
                <TranscriptSegment
                  key={segment.id}
                  segment={segment}
                  isActive={activeSegmentId === segment.id}
                  isEditMode={isEditingTranscript}
                  onSeek={handleNormalSegmentSeek}
                  onRequestEdit={openEditSegmentForm}
                  onRequestDelete={(seg) => setDeleteTarget(seg)}
                />
              )
            )}
          </div>
        )}
      </div>

      {/* Delete Transcript Segment Confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteSegmentMutation.isPending) setDeleteTarget(null);
        }}
        title="Delete transcript turn?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.text.slice(0, 90)}${deleteTarget.text.length > 90 ? "…" : ""}" permanently from this transcript?`
            : ""
        }
        confirmLabel="Delete turn"
        cancelLabel="Cancel"
        variant="destructive"
        loading={deleteSegmentMutation.isPending}
        onConfirm={() => void handleConfirmDeleteSegment()}
      />

      {/* Unsaved Transcript Edit Discard Guard */}
      <ConfirmDialog
        open={pendingDiscardAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDiscardAction(null);
        }}
        title="Discard unsaved transcript edits?"
        description="Your edits to this transcript segment have not been saved yet."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="destructive"
        onConfirm={() => {
          const nextAction = pendingDiscardAction;
          setPendingDiscardAction(null);
          setDraftValidationError(null);
          setDraftSubmitError(null);
          nextAction?.();
        }}
      />
    </section>
  );
}

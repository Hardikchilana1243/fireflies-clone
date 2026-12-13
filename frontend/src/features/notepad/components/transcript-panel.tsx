"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  LocateFixed,
  Maximize2,
  Minimize2,
  Pencil,
  Search,
  X,
} from "lucide-react";
import type { TranscriptSegment as TranscriptSegmentType } from "@/lib/api";
import {
  Button,
  EmptyState,
  IconButton,
  SearchInput,
  Tooltip,
  notify,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { searchTranscriptSegments } from "../utils/transcript-search";
import { sortTranscriptSegments } from "../utils/transcript-sync";
import { TranscriptSegment } from "./transcript-segment";

export interface TranscriptPanelProps {
  meetingId: number;
  segments: TranscriptSegmentType[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSeek?: (startMs: number) => void;
  onSeekAndPlay?: (startMs: number) => void;
  activeSegmentId?: number | null;
}

/** Reference-matched Fireflies right-side Transcript panel (`notepad_05.png`, `search_04.png`, `search_07.png`). */
export function TranscriptPanel({
  meetingId,
  segments,
  isExpanded,
  onToggleExpand,
  onSeek,
  onSeekAndPlay,
  activeSegmentId = null,
}: TranscriptPanelProps) {
  const orderedSegments = React.useMemo(
    () => sortTranscriptSegments(segments),
    [segments]
  );

  // Scoped per-meeting search state (resets cleanly without effect cascades when meeting switches)
  const [trackedMeetingId, setTrackedMeetingId] = React.useState(meetingId);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedMatchIndex, setSelectedMatchIndex] = React.useState(0);

  if (trackedMeetingId !== meetingId) {
    setTrackedMeetingId(meetingId);
    setIsSearchOpen(false);
    setSearchQuery("");
    setSelectedMatchIndex(0);
  }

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

  // Focus the search input whenever search opens
  React.useEffect(() => {
    if (!isSearchOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isSearchOpen]);

  // Auto-scroll only the transcript container during normal synchronized playback (paused while search filters results)
  React.useEffect(() => {
    if (isSearchFiltering) return;
    if (activeSegmentId === null) {
      lastScrolledSegmentIdRef.current = null;
      return;
    }
    if (!isFollowingPlayback) return;
    if (lastScrolledSegmentIdRef.current === activeSegmentId) return;

    lastScrolledSegmentIdRef.current = activeSegmentId;
    scrollSegmentIntoView(activeSegmentId);
  }, [activeSegmentId, isFollowingPlayback, isSearchFiltering, scrollSegmentIntoView]);

  // Restore scroll alignment when transcript panel expands/remounts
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

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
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
    if (!isSearchFiltering && activeSegmentId !== null && isFollowingPlayback) {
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
          {!isSearchFiltering && !isFollowingPlayback && activeSegmentId !== null ? (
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
                isSearchOpen && "bg-ff-brand-tint text-ff-brand-ink hover:bg-ff-brand-tint-hover"
              )}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>

          <Tooltip content="Edit transcript (Phase 18)" side="bottom">
            <IconButton
              aria-label="Edit transcript placeholder"
              variant="ghost"
              size="sm"
              onClick={() =>
                notify.info("Transcript editing arrives in Phase 18", {
                  description:
                    "Persistent segment add/edit/delete via /meetings/{id}/transcript connects in Phase 18.",
                })
              }
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Scrollable Transcript Turns / Search Results */}
      <div
        ref={scrollRef}
        data-testid="transcript-scroll-region"
        onWheel={handleUserScrollIntent}
        onTouchMove={handleUserScrollIntent}
        className="ff-scroll-region flex-1 px-3 py-3 lg:px-4 lg:py-4"
      >
        {orderedSegments.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No transcript segments yet"
            description="This meeting currently has no persisted speaker-labeled transcript turns."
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
            {orderedSegments.map((segment) => (
              <TranscriptSegment
                key={segment.id}
                segment={segment}
                isActive={activeSegmentId === segment.id}
                onSeek={handleNormalSegmentSeek}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSearch,
  MessageSquareText,
  Search,
  X,
} from "lucide-react";
import { Avatar, Badge, ErrorState, IconButton, Skeleton, Tooltip } from "@/components/ui";
import {
  formatDurationLabel,
  formatMeetingShortDate,
} from "@/features/meetings/utils/format-meeting";
import {
  useDebouncedValue,
  useGlobalSearchMeetings,
  useMeetingsList,
} from "@/features/meetings/hooks/use-meetings";
import { HighlightedText } from "@/features/notepad/components/highlighted-text";
import { formatTimestampMs } from "@/features/notepad/utils/format-timestamp";
import { findTextMatchRanges } from "@/features/notepad/utils/transcript-search";
import { getUserFriendlyErrorMessage, type GlobalSearchResultItem } from "@/lib/api";
import { cn } from "@/lib/cn";

/** Centered Fireflies Global Search Overlay searching across meeting titles and transcript content. */
export function GlobalSearchTriggerAndOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("search") ?? "";

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState(urlQuery);
  const [searchPage, setSearchPage] = React.useState(1);
  const [activeIndex, setActiveIndex] = React.useState(-1);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);

  const debouncedQuery = useDebouncedValue(query, 280);
  const trimmedDebounced = debouncedQuery.trim();
  const trimmedImmediate = query.trim();
  const isGlobalContentMode = trimmedDebounced.length > 0;

  const recentQuery = useMeetingsList(
    {
      sort: "newest",
      page: 1,
      page_size: 6,
    },
    { enabled: open && !isGlobalContentMode, keepPrevious: false }
  );

  const globalQuery = useGlobalSearchMeetings(trimmedDebounced, {
    page: searchPage,
    pageSize: 6,
    enabled: open && isGlobalContentMode,
  });

  const activeQueryState = isGlobalContentMode ? globalQuery : recentQuery;

  const normalizedResults: GlobalSearchResultItem[] = React.useMemo(() => {
    if (isGlobalContentMode) {
      return globalQuery.data?.items ?? [];
    }
    return (recentQuery.data?.items ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      meeting_date: m.meeting_date,
      duration_seconds: m.duration_seconds,
      source: m.source,
      title_match: false,
      transcript_match_count: 0,
      snippets: [],
      participants: m.participants.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        avatar_color: p.avatar_color,
      })),
    }));
  }, [globalQuery.data?.items, isGlobalContentMode, recentQuery.data?.items]);

  const totalMatches = isGlobalContentMode
    ? (globalQuery.data?.total ?? 0)
    : (recentQuery.data?.total ?? 0);
  const totalPages = isGlobalContentMode ? (globalQuery.data?.total_pages ?? 0) : 1;

  const openOverlay = React.useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery(urlQuery);
    setSearchPage(1);
    setActiveIndex(-1);
    setOpen(true);
  }, [urlQuery]);

  const closeOverlay = React.useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
    window.requestAnimationFrame(() => {
      const target = previousFocusRef.current ?? triggerRef.current;
      target?.focus();
    });
  }, []);

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) {
          inputRef.current?.focus();
          inputRef.current?.select();
        } else {
          openOverlay();
        }
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        closeOverlay();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, openOverlay, closeOverlay]);

  React.useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const applyLibrarySearch = (nextQuery: string) => {
    const params = new URLSearchParams(pathname === "/meetings" ? searchParams.toString() : "");
    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set("search", trimmed);
    } else {
      params.delete("search");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `/meetings?${qs}` : "/meetings");
    closeOverlay();
  };

  const navigateToResult = (
    item: GlobalSearchResultItem,
    timestampMs?: number
  ) => {
    setOpen(false);
    setActiveIndex(-1);

    if (typeof timestampMs === "number") {
      const params = new URLSearchParams();
      params.set("t", String(Math.max(0, Math.round(timestampMs))));
      if (trimmedDebounced) {
        params.set("q", trimmedDebounced);
      }
      router.push(`/meetings/${item.id}?${params.toString()}`);
      return;
    }

    if (isGlobalContentMode && !item.title_match && item.snippets.length > 0) {
      const params = new URLSearchParams();
      params.set("t", String(item.snippets[0].start_ms));
      params.set("q", trimmedDebounced);
      router.push(`/meetings/${item.id}?${params.toString()}`);
      return;
    }

    router.push(`/meetings/${item.id}`);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeOverlay();
      return;
    }
    if (event.key === "ArrowDown" && normalizedResults.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1 < normalizedResults.length ? prev + 1 : 0));
      return;
    }
    if (event.key === "ArrowUp" && normalizedResults.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : normalizedResults.length - 1
      );
      return;
    }
    if (
      event.key === "Enter" &&
      activeIndex >= 0 &&
      normalizedResults[activeIndex]
    ) {
      event.preventDefault();
      navigateToResult(normalizedResults[activeIndex]);
    }
  };

  return (
    <>
      <Tooltip content="Search meetings & transcripts" shortcut="Ctrl + K" side="bottom">
        <IconButton
          ref={triggerRef}
          aria-label="Open global search"
          variant="ghost"
          size="md"
          onClick={openOverlay}
          className={cn(
            "text-ff-ink-secondary hover:text-ff-heading",
            urlQuery && "bg-ff-brand-tint text-ff-brand-ink"
          )}
        >
          <Search className="h-[17px] w-[17px]" aria-hidden="true" />
        </IconButton>
      </Tooltip>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global meeting and transcript search"
          className="ff-motion-backdrop fixed inset-0 z-50 flex items-start justify-center px-4 pt-[68px]"
          style={{ backgroundColor: "var(--ff-backdrop)" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeOverlay();
            }
          }}
        >
          <div
            className="ff-motion-dialog w-full max-w-[600px] overflow-hidden rounded-ff-lg border border-ff-border-strong bg-ff-elevated"
            style={{ boxShadow: "var(--ff-shadow-dialog)" }}
          >
            {/* Top Search Input Row */}
            <form
              role="search"
              aria-label="Global meeting and transcript search"
              onSubmit={(event) => {
                event.preventDefault();
                applyLibrarySearch(query);
              }}
              className="flex items-center gap-2.5 border-b border-ff-border px-4 py-3"
            >
              <Search className="h-4 w-4 shrink-0 text-ff-ink-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                aria-label="Search by title or transcript keyword"
                aria-controls="global-search-results"
                aria-activedescendant={
                  activeIndex >= 0 && normalizedResults[activeIndex]
                    ? `global-search-option-${normalizedResults[activeIndex].id}`
                    : undefined
                }
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchPage(1);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search meeting titles and spoken transcripts..."
                className="h-7 flex-1 bg-transparent ff-body text-ff-heading placeholder:text-ff-ink-disabled focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query ? (
                <IconButton
                  aria-label="Clear search query"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setSearchPage(1);
                    setActiveIndex(-1);
                    inputRef.current?.focus();
                  }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              ) : null}
              <IconButton
                aria-label="Close global search"
                variant="ghost"
                size="sm"
                onClick={closeOverlay}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </form>

            {/* Live Search Results Panel */}
            <div
              id="global-search-results"
              role="listbox"
              aria-label="Matching meetings"
              className="ff-scroll-region max-h-[380px] divide-y divide-ff-border-subtle"
            >
              {activeQueryState.isPending ? (
                <div className="space-y-2 p-3" aria-label="Searching meetings">
                  <Skeleton className="h-12 w-full rounded-ff-sm" />
                  <Skeleton className="h-12 w-full rounded-ff-sm" />
                  <Skeleton className="h-12 w-full rounded-ff-sm" />
                </div>
              ) : activeQueryState.isError ? (
                <div className="p-3">
                  <ErrorState
                    title="Unable to search meetings"
                    message={getUserFriendlyErrorMessage(activeQueryState.error)}
                    retrying={activeQueryState.isFetching}
                    onRetry={() => activeQueryState.refetch()}
                  />
                </div>
              ) : normalizedResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                  <FileSearch className="h-5 w-5 text-ff-ink-muted" aria-hidden="true" />
                  <p className="mt-2 text-[13px] font-medium text-ff-heading">
                    {trimmedDebounced
                      ? `No titles or transcripts match "${trimmedDebounced}"`
                      : "No meetings found"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ff-ink-muted">
                    Performs case-insensitive literal matching across all meetings in SQLite.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between bg-ff-subcard px-4 py-1.5 text-[11px] font-medium text-ff-ink-muted">
                    <span>
                      {isGlobalContentMode
                        ? `Matching meetings (${totalMatches})`
                        : `Recent meetings (${totalMatches})`}
                    </span>
                    <div className="flex items-center gap-2">
                      {activeQueryState.isFetching ? <span>Updating…</span> : null}
                      {isGlobalContentMode && totalPages > 1 ? (
                        <div className="flex items-center gap-1">
                          <IconButton
                            aria-label="Previous search results page"
                            variant="ghost"
                            size="sm"
                            disabled={searchPage <= 1}
                            onClick={() => setSearchPage((p) => Math.max(1, p - 1))}
                            className="h-5 w-5"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          </IconButton>
                          <span className="ff-tabular-time">
                            {searchPage}/{totalPages}
                          </span>
                          <IconButton
                            aria-label="Next search results page"
                            variant="ghost"
                            size="sm"
                            disabled={searchPage >= totalPages}
                            onClick={() =>
                              setSearchPage((p) => Math.min(totalPages, p + 1))
                            }
                            className="h-5 w-5"
                          >
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </IconButton>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {normalizedResults.map((meeting, idx) => {
                    const isHighlighted = idx === activeIndex;
                    const primaryColor =
                      meeting.participants[0]?.avatar_color ?? "#5C6BC0";
                    const titleRanges = isGlobalContentMode
                      ? findTextMatchRanges(meeting.title, trimmedDebounced)
                      : [];
                    return (
                      <div key={meeting.id} className="bg-ff-elevated">
                        <button
                          id={`global-search-option-${meeting.id}`}
                          type="button"
                          role="option"
                          aria-selected={isHighlighted}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateToResult(meeting)}
                          className={cn(
                            "ff-motion-control flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left",
                            isHighlighted
                              ? "bg-ff-brand-tint/65 text-ff-heading"
                              : "hover:bg-ff-hover"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar
                              name={meeting.title}
                              initials={
                                meeting.title.trim().slice(0, 1).toUpperCase() || "M"
                              }
                              color={primaryColor}
                              shape="square"
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium text-ff-heading">
                                <HighlightedText
                                  text={meeting.title}
                                  ranges={titleRanges}
                                />
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ff-ink-muted ff-tabular-time">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3" aria-hidden="true" />
                                  {formatMeetingShortDate(meeting.meeting_date)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {formatDurationLabel(meeting.duration_seconds)}
                                </span>
                                {meeting.transcript_match_count > 0 ? (
                                  <Badge variant="brand">
                                    {meeting.transcript_match_count}{" "}
                                    {meeting.transcript_match_count === 1
                                      ? "transcript match"
                                      : "transcript matches"}
                                  </Badge>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <ArrowRight
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              isHighlighted ? "text-ff-brand-ink" : "text-ff-ink-muted"
                            )}
                            aria-hidden="true"
                          />
                        </button>

                        {/* Clickable Transcript Snippet Hits */}
                        {isGlobalContentMode && meeting.snippets.length > 0 ? (
                          <div className="space-y-1 px-4 pb-2.5 pl-[52px]">
                            {meeting.snippets.map((snippet) => {
                              const snippetRanges = findTextMatchRanges(
                                snippet.text,
                                trimmedDebounced
                              );
                              return (
                                <button
                                  key={snippet.segment_id}
                                  type="button"
                                  data-testid="global-search-snippet"
                                  onClick={() =>
                                    navigateToResult(meeting, snippet.start_ms)
                                  }
                                  className="ff-motion-control flex w-full items-start gap-2 rounded-ff-sm border border-ff-border-subtle bg-ff-subcard px-2.5 py-1.5 text-left hover:border-ff-brand/60 hover:bg-ff-hover"
                                >
                                  <MessageSquareText
                                    className="mt-0.5 h-3 w-3 shrink-0 text-ff-brand-ink"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 text-[11px]">
                                      <span className="font-mono font-medium text-ff-brand-ink">
                                        {formatTimestampMs(snippet.start_ms)}
                                      </span>
                                      {snippet.speaker_name ? (
                                        <span className="truncate font-medium text-ff-heading">
                                          {snippet.speaker_name}
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ff-ink-secondary">
                                      <HighlightedText
                                        text={snippet.text}
                                        ranges={snippetRanges}
                                      />
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* Footer Contract Hint & Apply-to-Library Action */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-border-subtle bg-ff-subcard px-4 py-2 text-[11px] text-ff-ink-muted">
              <span>
                Literal search across titles &amp; transcripts · ↑↓ to select · Enter to open
              </span>
              <div className="flex items-center gap-3">
                {urlQuery ? (
                  <button
                    type="button"
                    onClick={() => applyLibrarySearch("")}
                    className="font-medium text-ff-ink-secondary hover:text-ff-heading hover:underline"
                  >
                    Clear library filter
                  </button>
                ) : null}
                {trimmedImmediate ? (
                  <button
                    type="button"
                    onClick={() => applyLibrarySearch(trimmedImmediate)}
                    className="font-medium text-ff-brand-ink hover:underline"
                  >
                    Filter titles in Library
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

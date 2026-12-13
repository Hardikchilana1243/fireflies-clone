"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Calendar, Clock, FileSearch, Search, X } from "lucide-react";
import { Avatar, ErrorState, IconButton, Skeleton, Tooltip } from "@/components/ui";
import {
  formatDurationLabel,
  formatMeetingShortDate,
} from "@/features/meetings/utils/format-meeting";
import {
  useDebouncedValue,
  useMeetingsList,
} from "@/features/meetings/hooks/use-meetings";
import { getUserFriendlyErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";

/** Centered Fireflies Global Search Overlay (`16-global-search-overlay.webp`) backed by live title search API. */
export function GlobalSearchTriggerAndOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("search") ?? "";

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState(urlQuery);
  const [activeIndex, setActiveIndex] = React.useState(-1);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);

  const debouncedQuery = useDebouncedValue(query, 280);
  const trimmedDebounced = debouncedQuery.trim();
  const trimmedImmediate = query.trim();

  const { data, isPending, isFetching, isError, error, refetch } = useMeetingsList(
    {
      search: trimmedDebounced || undefined,
      sort: "newest",
      page: 1,
      page_size: 7,
    },
    { enabled: open, keepPrevious: false }
  );

  const results = React.useMemo(() => data?.items ?? [], [data?.items]);
  const totalMatches = data?.total ?? 0;

  const openOverlay = React.useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery(urlQuery);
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

  const navigateToMeeting = (meetingId: number) => {
    setOpen(false);
    setActiveIndex(-1);
    router.push(`/meetings/${meetingId}`);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeOverlay();
      return;
    }
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1 < results.length ? prev + 1 : 0));
      return;
    }
    if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
      return;
    }
    if (event.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      navigateToMeeting(results[activeIndex].id);
    }
  };

  return (
    <>
      <Tooltip content="Search meeting titles" shortcut="Ctrl + K" side="bottom">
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
          aria-label="Global meeting title search"
          className="ff-motion-backdrop fixed inset-0 z-50 flex items-start justify-center px-4 pt-[68px]"
          style={{ backgroundColor: "var(--ff-backdrop)" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeOverlay();
            }
          }}
        >
          <div
            className="ff-motion-dialog w-full max-w-[560px] overflow-hidden rounded-ff-lg border border-ff-border-strong bg-ff-elevated"
            style={{ boxShadow: "var(--ff-shadow-dialog)" }}
          >
            {/* Top Search Input Row */}
            <form
              role="search"
              aria-label="Global meeting title search"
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
                aria-label="Search by title or keyword"
                aria-controls="global-search-results"
                aria-activedescendant={
                  activeIndex >= 0 && results[activeIndex]
                    ? `global-search-option-${results[activeIndex].id}`
                    : undefined
                }
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search meeting titles.."
                className="h-7 flex-1 bg-transparent ff-body text-ff-heading placeholder:text-ff-ink-disabled focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query ? (
                <IconButton
                  aria-label="Clear search query"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery("");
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

            {/* Live Title Search Results Panel */}
            <div
              id="global-search-results"
              role="listbox"
              aria-label="Matching meetings"
              className="ff-scroll-region max-h-[340px] divide-y divide-ff-border-subtle"
            >
              {isPending ? (
                <div className="space-y-2 p-3" aria-label="Searching meetings">
                  <Skeleton className="h-11 w-full rounded-ff-sm" />
                  <Skeleton className="h-11 w-full rounded-ff-sm" />
                  <Skeleton className="h-11 w-full rounded-ff-sm" />
                </div>
              ) : isError ? (
                <div className="p-3">
                  <ErrorState
                    title="Unable to search meetings"
                    message={getUserFriendlyErrorMessage(error)}
                    retrying={isFetching}
                    onRetry={() => refetch()}
                  />
                </div>
              ) : results.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                  <FileSearch className="h-5 w-5 text-ff-ink-muted" aria-hidden="true" />
                  <p className="mt-2 text-[13px] font-medium text-ff-heading">
                    {trimmedDebounced
                      ? `No meetings match "${trimmedDebounced}"`
                      : "No meetings found"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ff-ink-muted">
                    Global search matches meeting titles persisted in SQLite.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between bg-ff-subcard px-4 py-1.5 text-[11px] font-medium text-ff-ink-muted">
                    <span>
                      {trimmedDebounced
                        ? `Title matches (${totalMatches})`
                        : `Recent meetings (${totalMatches})`}
                    </span>
                    {isFetching ? <span>Updating…</span> : null}
                  </div>
                  {results.map((meeting, idx) => {
                    const isHighlighted = idx === activeIndex;
                    const primaryColor = meeting.participants[0]?.avatar_color ?? "#5C6BC0";
                    return (
                      <button
                        key={meeting.id}
                        id={`global-search-option-${meeting.id}`}
                        type="button"
                        role="option"
                        aria-selected={isHighlighted}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => navigateToMeeting(meeting.id)}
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
                            initials={meeting.title.trim().slice(0, 1).toUpperCase() || "M"}
                            color={primaryColor}
                            shape="square"
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-ff-heading">
                              {meeting.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ff-ink-muted ff-tabular-time">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                {formatMeetingShortDate(meeting.meeting_date)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {formatDurationLabel(meeting.duration_seconds)}
                              </span>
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
                    );
                  })}
                </>
              )}
            </div>

            {/* Footer Contract Hint & Apply-to-Library Action */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-border-subtle bg-ff-subcard px-4 py-2 text-[11px] text-ff-ink-muted">
              <span>
                Searches meeting titles · ↑↓ to select · Enter to open · Esc to close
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
                    Filter Library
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

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  ListFilter,
  Search,
  Video,
} from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type MeetingListItem,
  type MeetingSort,
  type MeetingSource,
  type MeetingsListParams,
} from "@/lib/api";
import {
  Button,
  EmptyState,
  ErrorState,
  FilterChip,
  IconButton,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  notify,
} from "@/components/ui";
import { useMeetingsList } from "../hooks/use-meetings";
import { formatSourceLabel, groupMeetingsByDate } from "../utils/format-meeting";
import { MeetingDateGroup } from "./meeting-date-group";
import { MeetingDetailsDrawer } from "./meeting-details-drawer";
import { MeetingsLoadingState } from "./meetings-loading-state";

const ALLOWED_SOURCES = new Set<MeetingSource>(["seeded", "manual", "uploaded"]);
const DEFAULT_PAGE_SIZE = 20;

/** Database-backed Fireflies Meetings Library connecting to `GET /api/v1/meetings`. */
export function MeetingsLibrary() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawSource = searchParams.get("source");
  const activeSource: MeetingSource | undefined =
    rawSource && ALLOWED_SOURCES.has(rawSource as MeetingSource)
      ? (rawSource as MeetingSource)
      : undefined;

  const activeSearch = searchParams.get("search")?.trim() || undefined;
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [sortOrder, setSortOrder] = React.useState<MeetingSort>("newest");
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(() => new Set());
  const [detailsMeeting, setDetailsMeeting] = React.useState<MeetingListItem | null>(null);

  const queryFilters: MeetingsListParams = {
    search: activeSearch,
    source: activeSource,
    sort: sortOrder,
    page: currentPage,
    page_size: DEFAULT_PAGE_SIZE,
  };

  const { data, isPending, isFetching, isError, error, refetch } =
    useMeetingsList(queryFilters);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 0;
  const hasFilters = Boolean(activeSource || activeSearch);

  const groups = React.useMemo(() => groupMeetingsByDate(items), [items]);

  const handleToggleSelected = (meetingId: number, isChecked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isChecked) {
        next.add(meetingId);
      } else {
        next.delete(meetingId);
      }
      return next;
    });
  };

  const updateQueryParam = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    const qs = params.toString();
    router.push(qs ? `/meetings?${qs}` : "/meetings");
  };

  const rangeStart = total === 0 ? 0 : (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, currentPage * DEFAULT_PAGE_SIZE);

  return (
    <div className="px-4 py-4 lg:px-6 lg:py-5">
      {/* Reference-matched Meetings Toolbar (`notebook_08.png`) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ff-border-subtle pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            value={sortOrder}
            onValueChange={(value) => {
              setSortOrder(value as MeetingSort);
              if (currentPage !== 1) {
                updateQueryParam({ page: null });
              }
            }}
          >
            <TabsList variant="segmented" aria-label="Sort meetings by recency">
              <TabsTrigger value="newest" variant="segmented">
                Newest first
              </TabsTrigger>
              <TabsTrigger value="oldest" variant="segmented">
                Oldest first
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="hidden h-5 w-px bg-ff-border sm:block" aria-hidden="true" />

          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<ListFilter className="h-3.5 w-3.5 text-ff-ink-muted" />}
            onClick={() =>
              notify.info("Participant & date filters connect in Phase 13", {
                description:
                  "Advanced two-pane participant and calendar date-range popovers are implemented in Phase 13.",
              })
            }
            className="h-[32px]"
          >
            Filters
          </Button>

          {activeSource ? (
            <FilterChip
              prefix="Source"
              label={formatSourceLabel(activeSource)}
              onRemove={() => updateQueryParam({ source: null, page: null })}
            />
          ) : null}

          {activeSearch ? (
            <FilterChip
              prefix="Search"
              label={activeSearch}
              onRemove={() => updateQueryParam({ search: null, page: null })}
            />
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.size > 0 ? (
            <span className="ff-meta font-medium text-ff-brand-hover">
              {selectedIds.size} selected
            </span>
          ) : null}
          <Tooltip content="Filter meetings by title (Phase 13)">
            <IconButton
              aria-label="Open local library search"
              variant="outline"
              onClick={() =>
                notify.info("Use the top search bar (Ctrl + K)", {
                  description:
                    "Inline toolbar search expansion and full filter synchronization arrive in Phase 13.",
                })
              }
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* Main Chronological Library Content */}
      <div className="mt-4">
        {isPending ? (
          <MeetingsLoadingState />
        ) : isError ? (
          <ErrorState
            title="Unable to load meetings"
            message={getUserFriendlyErrorMessage(error)}
            retrying={isFetching}
            onRetry={() => refetch()}
          />
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={<FolderOpen className="h-5 w-5" />}
              title="No meetings match these filters"
              description="Try clearing active source or title search filters to view all meetings."
              action={
                <Link href="/meetings">
                  <Button variant="secondary" size="sm">
                    Clear all filters
                  </Button>
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={<Video className="h-5 w-5" />}
              title="No meetings yet"
              description="Your Fireflies library is empty. Transcript upload, paste, and manual creation arrive in Phase 18."
            />
          )
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <MeetingDateGroup
                key={group.key}
                group={group}
                selectedIds={selectedIds}
                onToggleSelected={handleToggleSelected}
                onOpenDetails={(meeting) => setDetailsMeeting(meeting)}
              />
            ))}

            {/* Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ff-border-subtle pt-4">
              <p className="ff-meta ff-tabular-time">
                Showing {rangeStart}–{rangeEnd} of {total}{" "}
                {total === 1 ? "meeting" : "meetings"}
              </p>

              {totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage <= 1 || isFetching}
                    leadingIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                    onClick={() =>
                      updateQueryParam({
                        page: currentPage > 2 ? String(currentPage - 1) : null,
                      })
                    }
                  >
                    Previous
                  </Button>
                  <span className="ff-meta ff-tabular-time">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage >= totalPages || isFetching}
                    trailingIcon={<ChevronRight className="h-3.5 w-3.5" />}
                    onClick={() => updateQueryParam({ page: String(currentPage + 1) })}
                  >
                    Next
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Right-Side Details Drawer */}
      <MeetingDetailsDrawer
        selectedMeeting={detailsMeeting}
        onClose={() => setDetailsMeeting(null)}
      />
    </div>
  );
}

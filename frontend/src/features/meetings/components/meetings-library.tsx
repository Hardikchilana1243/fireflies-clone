"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  PanelRightOpen,
  Search,
  Video,
  X,
} from "lucide-react";
import {
  getUserFriendlyErrorMessage,
  type MeetingListItem,
  type MeetingSort,
  type MeetingSource,
  type MeetingsListParams,
} from "@/lib/api";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FilterChip,
  IconButton,
  SearchInput,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
} from "@/components/ui";
import { useMeetingsList } from "../hooks/use-meetings";
import { formatSourceLabel, groupMeetingsByDate } from "../utils/format-meeting";
import { AskFredPanel } from "./ask-fred-panel";
import { FiltersPopover } from "./filters-popover";
import { MeetingDateGroup } from "./meeting-date-group";
import { MeetingDetailsDrawer } from "./meeting-details-drawer";
import { MeetingsLoadingState } from "./meetings-loading-state";

const ALLOWED_SOURCES = new Set<MeetingSource>(["seeded", "manual", "uploaded"]);
const DEFAULT_PAGE_SIZE = 20;

interface LocalLibrarySearchProps {
  initialQuery: string;
  onApplySearch: (nextQuery: string | null) => void;
}

function LocalLibrarySearchControl({
  initialQuery,
  onApplySearch,
}: LocalLibrarySearchProps) {
  const [open, setOpen] = React.useState(Boolean(initialQuery));
  const [value, setValue] = React.useState(initialQuery);
  const inputRef = React.useRef<HTMLInputElement>(null);

  if (!open) {
    return (
      <Tooltip content="Filter library by title" side="bottom">
        <IconButton
          aria-label="Open local library search"
          variant="outline"
          onClick={() => {
            setOpen(true);
            window.requestAnimationFrame(() => inputRef.current?.focus());
          }}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </Tooltip>
    );
  }

  return (
    <form
      role="search"
      aria-label="Filter library by meeting title"
      onSubmit={(event) => {
        event.preventDefault();
        onApplySearch(value.trim() || null);
      }}
      className="flex items-center gap-1"
    >
      <SearchInput
        ref={inputRef}
        aria-label="Filter meetings by title"
        value={value}
        onValueChange={setValue}
        onClear={() => onApplySearch(null)}
        placeholder="Filter by title..."
        className="h-[32px] w-[200px] text-[12px]"
      />
      <IconButton
        aria-label="Close local library search"
        variant="ghost"
        size="sm"
        onClick={() => {
          setOpen(false);
          if (initialQuery) {
            onApplySearch(null);
          }
        }}
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </IconButton>
    </form>
  );
}

/** Database-backed four-region Fireflies Meetings Library connecting to `GET /api/v1/meetings`. */
export function MeetingsLibrary() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawSource = searchParams.get("source");
  const activeSource: MeetingSource | undefined =
    rawSource && ALLOWED_SOURCES.has(rawSource as MeetingSource)
      ? (rawSource as MeetingSource)
      : undefined;

  const activeScope = searchParams.get("scope");
  const activeSearch = searchParams.get("search")?.trim() || undefined;
  const activeParticipant = searchParams.get("participant")?.trim() || undefined;
  const activeDateFrom = searchParams.get("date_from")?.trim() || undefined;
  const activeDateTo = searchParams.get("date_to")?.trim() || undefined;

  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [sortOrder, setSortOrder] = React.useState<MeetingSort>("newest");
  const [mineTab, setMineTab] = React.useState<"hosted" | "shared">("hosted");
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(() => new Set());
  const [detailsMeeting, setDetailsMeeting] = React.useState<MeetingListItem | null>(null);
  const [askFredOpen, setAskFredOpen] = React.useState(true);

  const queryFilters: MeetingsListParams = {
    search: activeSearch,
    participant: activeParticipant,
    source: activeSource,
    date_from: activeDateFrom,
    date_to: activeDateTo,
    sort: sortOrder,
    page: currentPage,
    page_size: DEFAULT_PAGE_SIZE,
  };

  const isVoiceAgentScope = activeScope === "voice-agents";
  const isSharedDemoEmpty = activeScope === "mine" && mineTab === "shared";

  const { data, isPending, isFetching, isError, error, refetch } =
    useMeetingsList(queryFilters);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 0;
  const hasFilters = Boolean(
    activeSource || activeSearch || activeParticipant || activeDateFrom || activeDateTo
  );

  const groups = React.useMemo(() => groupMeetingsByDate(items), [items]);
  const availableParticipants = React.useMemo(
    () => items.flatMap((meeting) => meeting.participants),
    [items]
  );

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

  const clearAllBackendFilters = () => {
    updateQueryParam({
      source: null,
      search: null,
      participant: null,
      date_from: null,
      date_to: null,
      page: null,
    });
  };

  const scopeLabel =
    activeScope === "mine"
      ? mineTab === "shared"
        ? "Shared with me"
        : "Hosted by me"
      : activeScope === "voice-agents"
        ? "Voice Agent Meetings"
        : activeSource === "uploaded"
          ? "Uploads"
          : "All Meetings";

  const rangeStart = total === 0 ? 0 : (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, currentPage * DEFAULT_PAGE_SIZE);

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Region 3: Central Meetings Library */}
      <section
        aria-label="Meetings library"
        className="ff-scroll-region flex-1 min-w-0 px-4 py-4 lg:px-6 lg:py-5"
      >
        {/* Reference-matched Meetings Toolbar (`06-my-meetings.webp`, `07-all-meetings.webp`, `18`, `19`) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ff-border-subtle pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeScope === "mine" ? (
              <Tabs
                value={mineTab}
                onValueChange={(value) => setMineTab(value as "hosted" | "shared")}
              >
                <TabsList variant="segmented" aria-label="My Meetings ownership view">
                  <TabsTrigger value="hosted" variant="segmented">
                    Hosted by me
                  </TabsTrigger>
                  <TabsTrigger value="shared" variant="segmented">
                    Shared with me
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            ) : null}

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

            <FiltersPopover
              availableParticipants={availableParticipants}
              activeParticipant={activeParticipant}
              activeSource={activeSource}
              activeDateFrom={activeDateFrom}
              activeDateTo={activeDateTo}
              onSelectParticipant={(name) =>
                updateQueryParam({ participant: name, page: null })
              }
              onSelectSource={(source) =>
                updateQueryParam({ source, scope: null, page: null })
              }
              onSelectDateRange={(from, to) =>
                updateQueryParam({ date_from: from, date_to: to, page: null })
              }
              onClearAll={clearAllBackendFilters}
            />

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

            {activeParticipant ? (
              <FilterChip
                prefix="Participant"
                label={activeParticipant}
                onRemove={() => updateQueryParam({ participant: null, page: null })}
              />
            ) : null}

            {activeDateFrom || activeDateTo ? (
              <FilterChip
                prefix="Date"
                label={`${activeDateFrom ?? "Start"} → ${activeDateTo ?? "Today"}`}
                onRemove={() =>
                  updateQueryParam({ date_from: null, date_to: null, page: null })
                }
              />
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.size > 0 ? (
              <span className="ff-meta font-medium text-ff-brand-ink">
                {selectedIds.size} selected
              </span>
            ) : null}

            <LocalLibrarySearchControl
              key={activeSearch ?? "__empty__"}
              initialQuery={activeSearch ?? ""}
              onApplySearch={(nextSearch) =>
                updateQueryParam({ search: nextSearch, page: null })
              }
            />

            {!askFredOpen ? (
              <Tooltip content="Show Ask Fred panel" side="bottom">
                <IconButton
                  aria-label="Show Ask Fred panel"
                  variant="outline"
                  className="hidden xl:inline-flex"
                  onClick={() => setAskFredOpen(true)}
                >
                  <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              </Tooltip>
            ) : null}
          </div>
        </div>

        {/* Honest Demo Adaptation Notice for `My Meetings` (`18-hosted-by-me.webp`) */}
        {activeScope === "mine" ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2 text-[12px]">
            <div className="flex items-center gap-2 text-ff-ink-secondary">
              <Badge variant="neutral">Demo Adaptation</Badge>
              <span>
                Single-user demo mode: multi-user ownership and sharing permissions are
                placeholders.
              </span>
            </div>
            <Link
              href="/meetings"
              className="text-[12px] font-medium text-ff-brand-ink hover:underline"
            >
              View All Meetings
            </Link>
          </div>
        ) : null}

        {/* Main Content Body */}
        <div className="mt-4">
          {isVoiceAgentScope ? (
            <EmptyState
              icon={<Bot className="h-5 w-5" />}
              title="Voice agent meetings are a placeholder"
              description="Autonomous voice agents are outside the mandatory assignment scope. View All Meetings for persisted SQLite recordings and transcripts."
              action={
                <Link href="/meetings">
                  <Button variant="primary" size="sm">
                    Back to All Meetings
                  </Button>
                </Link>
              }
            />
          ) : isSharedDemoEmpty ? (
            <EmptyState
              icon={<Video className="h-5 w-5" />}
              title="No meetings shared with you yet"
              description="Meetings shared across teammates require multi-user collaboration, which is outside this single-workspace assignment."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setMineTab("hosted")}
                >
                  View Hosted by me
                </Button>
              }
            />
          ) : isPending ? (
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
                description="Try clearing active source, participant, date, or title search filters to view all meetings."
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
      </section>

      {/* Region 4: Right-Side Ask Fred Placeholder Panel (`06-my-meetings.webp`, `07-all-meetings.webp`) */}
      {askFredOpen ? (
        <AskFredPanel
          scopeLabel={scopeLabel}
          onClosePanel={() => setAskFredOpen(false)}
          className="hidden xl:flex"
        />
      ) : null}

      {/* Right-Side Details Drawer */}
      <MeetingDetailsDrawer
        selectedMeeting={detailsMeeting}
        onClose={() => setDetailsMeeting(null)}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  PanelRightOpen,
  Plus,
  Search,
  Upload,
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
import { useDebouncedValue, useMeetingsList } from "../hooks/use-meetings";
import { formatSourceLabel, groupMeetingsByDate } from "../utils/format-meeting";
import { useCaptureModal } from "@/components/workspace";
import { saveLastMeetingsUrl } from "@/features/notepad/utils/format-timestamp";
import { AskFredPanel } from "./ask-fred-panel";
import { DeleteMeetingDialog } from "./delete-meeting-dialog";
import { EditMeetingDialog } from "./edit-meeting-dialog";
import { FiltersPopover } from "./filters-popover";
import { MeetingDateGroup } from "./meeting-date-group";
import { MeetingDetailsDrawer } from "./meeting-details-drawer";
import { MeetingsLoadingState } from "./meetings-loading-state";

const ALLOWED_SOURCES = new Set<MeetingSource>(["seeded", "manual", "uploaded"]);
const DEFAULT_PAGE_SIZE = 20;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoCalendarDate(value: string | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

interface LocalLibrarySearchProps {
  initialQuery: string;
  onApplySearch: (nextQuery: string | null, historyMode: "push" | "replace") => void;
}

function LocalLibrarySearchControl({
  initialQuery,
  onApplySearch,
}: LocalLibrarySearchProps) {
  const [open, setOpen] = React.useState(Boolean(initialQuery));
  const [value, setValue] = React.useState(initialQuery);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const debouncedValue = useDebouncedValue(value, 300);

  // Sync debounced typing cleanly via router.replace without creating excessive browser history
  React.useEffect(() => {
    if (!open) return;
    const normalizedInput = debouncedValue.trim();
    const normalizedInitial = initialQuery.trim();
    if (normalizedInput !== normalizedInitial) {
      onApplySearch(normalizedInput || null, "replace");
    }
  }, [debouncedValue, initialQuery, onApplySearch, open]);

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
        onApplySearch(value.trim() || null, "push");
      }}
      className="flex items-center gap-1"
    >
      <SearchInput
        ref={inputRef}
        aria-label="Filter meetings by title"
        value={value}
        onValueChange={setValue}
        onClear={() => onApplySearch(null, "push")}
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
            onApplySearch(null, "push");
          }
        }}
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </IconButton>
    </form>
  );
}

/** Database-backed four-region Fireflies Meetings Library synchronized cleanly with URL search parameters. */
export function MeetingsLibrary() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const { openCaptureModal } = useCaptureModal();

  React.useEffect(() => {
    saveLastMeetingsUrl(
      searchParamsString ? `/meetings?${searchParamsString}` : "/meetings"
    );
  }, [searchParamsString]);

  // Safely normalize & parse all URL query parameters
  const rawScope = searchParams.get("scope");
  const activeScope =
    rawScope === "mine" || rawScope === "voice-agents" || rawScope === "uploads"
      ? rawScope
      : undefined;

  const rawSource = searchParams.get("source");
  const urlSource: MeetingSource | undefined =
    rawSource && ALLOWED_SOURCES.has(rawSource as MeetingSource)
      ? (rawSource as MeetingSource)
      : undefined;
  const effectiveSource: MeetingSource | undefined =
    activeScope === "uploads" ? "uploaded" : urlSource;

  const rawTab = searchParams.get("tab");
  const mineTab: "hosted" | "shared" = rawTab === "shared" ? "shared" : "hosted";

  const activeSearch = searchParams.get("search")?.trim() || undefined;
  const activeParticipant = searchParams.get("participant")?.trim() || undefined;
  const activeTopic = searchParams.get("topic")?.trim() || undefined;

  const rawDateFrom = searchParams.get("date_from");
  const rawDateTo = searchParams.get("date_to");
  const validDateFrom = isValidIsoCalendarDate(rawDateFrom) ? rawDateFrom : undefined;
  const validDateTo = isValidIsoCalendarDate(rawDateTo) ? rawDateTo : undefined;
  const hasInvalidDateOrder = Boolean(
    validDateFrom && validDateTo && validDateFrom > validDateTo
  );

  const rawSort = searchParams.get("sort");
  const sortOrder: MeetingSort = rawSort === "oldest" ? "oldest" : "newest";

  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(() => new Set());
  const [detailsMeeting, setDetailsMeeting] = React.useState<MeetingListItem | null>(null);
  const [editTarget, setEditTarget] = React.useState<MeetingListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MeetingListItem | null>(null);
  const [askFredOpen, setAskFredOpen] = React.useState(true);

  const isVoiceAgentScope = activeScope === "voice-agents";
  const isSharedDemoEmpty = activeScope === "mine" && mineTab === "shared";

  const queryFilters: MeetingsListParams = {
    search: activeSearch,
    participant: activeParticipant,
    topic: activeTopic,
    source: effectiveSource,
    date_from: hasInvalidDateOrder ? undefined : validDateFrom,
    date_to: hasInvalidDateOrder ? undefined : validDateTo,
    sort: sortOrder,
    page: currentPage,
    page_size: DEFAULT_PAGE_SIZE,
  };

  const { data, isPending, isFetching, isError, error, refetch } = useMeetingsList(
    queryFilters,
    { enabled: !isVoiceAgentScope && !isSharedDemoEmpty && !hasInvalidDateOrder }
  );

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 0;
  const isPageOutOfRange = total > 0 && totalPages > 0 && currentPage > totalPages;

  const hasFilters = Boolean(
    urlSource ||
      activeSearch ||
      activeParticipant ||
      activeTopic ||
      validDateFrom ||
      validDateTo
  );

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

  const updateQueryParam = React.useCallback(
    (
      updates: Record<string, string | null>,
      mode: "push" | "replace" = "push"
    ) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      const target = qs ? `/meetings?${qs}` : "/meetings";
      if (mode === "replace") {
        router.replace(target);
      } else {
        router.push(target);
      }
    },
    [router, searchParams]
  );

  const clearAllFiltersPreservingSection = () => {
    updateQueryParam({
      source: null,
      search: null,
      participant: null,
      topic: null,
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
        : activeScope === "uploads" || effectiveSource === "uploaded"
          ? "Uploads"
          : "All Meetings";

  const rangeStart = total === 0 || isPageOutOfRange ? 0 : (currentPage - 1) * DEFAULT_PAGE_SIZE + 1;
  const rangeEnd = isPageOutOfRange ? 0 : Math.min(total, currentPage * DEFAULT_PAGE_SIZE);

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
                onValueChange={(value) =>
                  updateQueryParam({
                    tab: value === "shared" ? "shared" : null,
                    page: null,
                  })
                }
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
                updateQueryParam({
                  sort: value === "oldest" ? "oldest" : null,
                  page: null,
                });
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
              activeParticipant={activeParticipant}
              activeTopic={activeTopic}
              activeSource={urlSource}
              showCapturedFromSourceFilter={activeScope !== "uploads"}
              activeDateFrom={validDateFrom}
              activeDateTo={validDateTo}
              onSelectParticipant={(name) =>
                updateQueryParam({ participant: name, page: null })
              }
              onSelectTopic={(topicName) =>
                updateQueryParam({ topic: topicName, page: null })
              }
              onSelectSource={(source) =>
                updateQueryParam({ source, page: null })
              }
              onSelectDateRange={(from, to) =>
                updateQueryParam({ date_from: from, date_to: to, page: null })
              }
              onClearAll={clearAllFiltersPreservingSection}
            />

            {urlSource && activeScope !== "uploads" ? (
              <FilterChip
                prefix="Source"
                label={formatSourceLabel(urlSource)}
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

            {activeTopic ? (
              <FilterChip
                prefix="Topic"
                label={activeTopic}
                onRemove={() => updateQueryParam({ topic: null, page: null })}
              />
            ) : null}

            {validDateFrom || validDateTo ? (
              <FilterChip
                prefix="Date"
                label={`${validDateFrom ?? "Start"} → ${validDateTo ?? "Today"}`}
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
              onApplySearch={(nextSearch, mode) =>
                updateQueryParam({ search: nextSearch, page: null }, mode)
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

        {/* Safe Validation Recovery if URL contains inverted date_from > date_to */}
        {hasInvalidDateOrder ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-ff-md border border-ff-danger/40 bg-ff-danger-tint px-4 py-3 text-[13px] text-ff-heading"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-ff-danger" aria-hidden="true" />
              <span>
                Start date ({validDateFrom}) cannot be later than end date ({validDateTo}).
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateQueryParam({ date_from: null, date_to: null, page: null })}
            >
              Reset date range
            </Button>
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
                  onClick={() => updateQueryParam({ tab: null })}
                >
                  View Hosted by me
                </Button>
              }
            />
          ) : hasInvalidDateOrder ? null : isPending ? (
            <MeetingsLoadingState />
          ) : isError ? (
            <ErrorState
              title="Unable to load meetings"
              message={getUserFriendlyErrorMessage(error)}
              retrying={isFetching}
              onRetry={() => refetch()}
            />
          ) : isPageOutOfRange ? (
            <EmptyState
              icon={<FolderOpen className="h-5 w-5" />}
              title={`Page ${currentPage} has no results`}
              description={`There are ${total} matching meetings across ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => updateQueryParam({ page: null })}
                >
                  Return to Page 1
                </Button>
              }
            />
          ) : items.length === 0 ? (
            activeScope === "uploads" && !hasFilters ? (
              <EmptyState
                icon={<Upload className="h-5 w-5" />}
                title="No uploaded transcripts yet"
                description="Upload a UTF-8 .txt or .vtt transcript file to create a meeting with speakers, timestamps, and local heuristic summary."
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      leadingIcon={<Upload className="h-3.5 w-3.5" />}
                      onClick={() => openCaptureModal("upload")}
                    >
                      Upload transcript (.txt / .vtt)
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openCaptureModal("paste")}
                    >
                      Paste transcript
                    </Button>
                  </div>
                }
              />
            ) : hasFilters || activeScope === "uploads" ? (
              <EmptyState
                icon={<FolderOpen className="h-5 w-5" />}
                title="No meetings match these filters"
                description="Try clearing active source, participant, date, or title search filters to view all meetings."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={clearAllFiltersPreservingSection}
                  >
                    Clear all filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Video className="h-5 w-5" />}
                title="No meetings yet"
                description="Upload a .txt/.vtt transcript, paste notes, or create a manual meeting to get started."
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      leadingIcon={<Upload className="h-3.5 w-3.5" />}
                      onClick={() => openCaptureModal("upload")}
                    >
                      Upload transcript
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leadingIcon={<FileText className="h-3.5 w-3.5" />}
                      onClick={() => openCaptureModal("paste")}
                    >
                      Paste transcript
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leadingIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => openCaptureModal("manual")}
                    >
                      Create manual
                    </Button>
                  </div>
                }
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
                  onEditMeeting={(meeting) => setEditTarget(meeting)}
                  onDeleteMeeting={(meeting) => setDeleteTarget(meeting)}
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
        onEditMeeting={(meeting) => setEditTarget(meeting)}
      />

      {/* Edit Meeting Metadata & Participants Dialog */}
      <EditMeetingDialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        meeting={editTarget}
      />

      {/* Confirmed Cascade Delete Meeting Dialog */}
      <DeleteMeetingDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        meeting={deleteTarget}
        onDeleted={(deletedId) => {
          if (detailsMeeting?.id === deletedId) setDetailsMeeting(null);
          setSelectedIds((prev) => {
            if (!prev.has(deletedId)) return prev;
            const next = new Set(prev);
            next.delete(deletedId);
            return next;
          });
        }}
      />
    </div>
  );
}

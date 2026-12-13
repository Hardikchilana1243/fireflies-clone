"use client";

import * as React from "react";
import {
  Calendar,
  Check,
  Clock,
  Eye,
  Hash,
  ListFilter,
  Mic,
  User,
  Users,
} from "lucide-react";
import { getUserFriendlyErrorMessage, type MeetingSource } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  ErrorState,
  FieldError,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchInput,
  Skeleton,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  useDebouncedValue,
  useParticipantsDirectory,
  useTopicsDirectory,
} from "../hooks/use-meetings";

type FilterCategory =
  | "hosted-by"
  | "participants"
  | "topics"
  | "date-range"
  | "duration"
  | "captured-from"
  | "privacy";

const CATEGORIES: Array<{
  id: FilterCategory;
  label: string;
  icon: typeof User;
}> = [
  { id: "hosted-by", label: "Hosted by", icon: User },
  { id: "participants", label: "Participants", icon: Users },
  { id: "topics", label: "Topics", icon: Hash },
  { id: "date-range", label: "Date Range", icon: Calendar },
  { id: "duration", label: "Duration", icon: Clock },
  { id: "captured-from", label: "Captured From", icon: Mic },
  { id: "privacy", label: "Privacy", icon: Eye },
];

export type DatePresetKey = "any" | "today" | "7d" | "14d" | "30d" | "custom";

export interface FiltersPopoverProps {
  activeParticipant?: string;
  activeTopic?: string;
  activeSource?: MeetingSource;
  showCapturedFromSourceFilter?: boolean;
  activeDateFrom?: string;
  activeDateTo?: string;
  onSelectParticipant: (participantName: string | null) => void;
  onSelectTopic: (topicName: string | null) => void;
  onSelectSource: (source: MeetingSource | null) => void;
  onSelectDateRange: (dateFrom: string | null, dateTo: string | null) => void;
  onClearAll: () => void;
}

/** Compute UTC calendar day string `YYYY-MM-DD` without local midnight timezone shift. */
export function utcDaysAgoIso(daysAgo: number): string {
  const now = new Date();
  const utcDay = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - daysAgo
  );
  return new Date(utcDay).toISOString().slice(0, 10);
}

/** Reference-matched two-pane Filters popover (`13-filters-host.webp`, `14-filters-date-range.webp`, `15-filters-participants.webp`). */
export function FiltersPopover({
  activeParticipant,
  activeTopic,
  activeSource,
  showCapturedFromSourceFilter = true,
  activeDateFrom,
  activeDateTo,
  onSelectParticipant,
  onSelectTopic,
  onSelectSource,
  onSelectDateRange,
  onClearAll,
}: FiltersPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [activeCategory, setActiveCategory] =
    React.useState<FilterCategory>("participants");
  const [participantSearch, setParticipantSearch] = React.useState("");
  const [topicSearch, setTopicSearch] = React.useState("");
  const [customFrom, setCustomFrom] = React.useState(activeDateFrom ?? "");
  const [customTo, setCustomTo] = React.useState(activeDateTo ?? "");
  const [customExpanded, setCustomExpanded] = React.useState(false);
  const [dateValidationError, setDateValidationError] = React.useState<string | null>(
    null
  );

  const debouncedParticipantSearch = useDebouncedValue(participantSearch, 240);
  const {
    data: directoryData,
    isPending: isParticipantsPending,
    isFetching: isParticipantsFetching,
    isError: isParticipantsError,
    error: participantsError,
    refetch: refetchParticipants,
  } = useParticipantsDirectory(
    debouncedParticipantSearch,
    open && activeCategory === "participants"
  );

  const debouncedTopicSearch = useDebouncedValue(topicSearch, 240);
  const {
    data: topicsDirectoryData,
    isPending: isTopicsPending,
    isFetching: isTopicsFetching,
    isError: isTopicsError,
    error: topicsError,
    refetch: refetchTopics,
  } = useTopicsDirectory(
    debouncedTopicSearch,
    open && activeCategory === "topics"
  );

  const directoryItems = directoryData?.items ?? [];
  const topicItems = topicsDirectoryData?.items ?? [];

  const activeCount =
    (activeParticipant ? 1 : 0) +
    (activeTopic ? 1 : 0) +
    (showCapturedFromSourceFilter && activeSource ? 1 : 0) +
    (activeDateFrom || activeDateTo ? 1 : 0);

  const activePreset: DatePresetKey = React.useMemo(() => {
    if (!activeDateFrom && !activeDateTo) return "any";
    const today = utcDaysAgoIso(0);
    if (activeDateFrom === today && activeDateTo === today) return "today";
    if (activeDateFrom === utcDaysAgoIso(6) && activeDateTo === today) return "7d";
    if (activeDateFrom === utcDaysAgoIso(13) && activeDateTo === today) return "14d";
    if (activeDateFrom === utcDaysAgoIso(29) && activeDateTo === today) return "30d";
    return "custom";
  }, [activeDateFrom, activeDateTo]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setCustomFrom(activeDateFrom ?? "");
      setCustomTo(activeDateTo ?? "");
      setDateValidationError(null);
      if (activePreset === "custom") {
        setCustomExpanded(true);
      }
    }
    setOpen(nextOpen);
  };

  const handleApplyCustomDateRange = () => {
    const fromTrimmed = customFrom.trim();
    const toTrimmed = customTo.trim();
    if (!fromTrimmed && !toTrimmed) {
      setDateValidationError("Select at least a start date or an end date.");
      return;
    }
    if (fromTrimmed && toTrimmed && fromTrimmed > toTrimmed) {
      setDateValidationError("Start date cannot be later than end date.");
      return;
    }
    setDateValidationError(null);
    onSelectDateRange(fromTrimmed || null, toTrimmed || null);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label="Open meeting filters"
          leadingIcon={<ListFilter className="h-3.5 w-3.5 text-ff-ink-muted" />}
          className={cn(
            "h-[32px]",
            (open || activeCount > 0) &&
              "border-ff-border-active bg-ff-brand-tint text-ff-brand-ink"
          )}
        >
          Filters
          {activeCount > 0 ? (
            <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ff-brand px-1 text-[10px] font-semibold text-white">
              {activeCount}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[min(94vw,520px)] overflow-hidden p-0"
      >
        <div className="flex min-h-[324px] flex-col sm:flex-row">
          {/* Left Filter Category Rail (`13-filters-host.webp` / `15-filters-participants.webp`) */}
          <div className="flex w-full shrink-0 flex-col justify-between border-b border-ff-border bg-ff-surface p-2 sm:w-[172px] sm:border-b-0 sm:border-r">
            <div className="space-y-0.5" role="tablist" aria-label="Filter categories">
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                const isSelected = activeCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveCategory(category.id)}
                    className={cn(
                      "ff-motion-control flex w-full items-center gap-2 rounded-ff-sm px-2.5 py-2 text-left text-[12px] font-medium",
                      isSelected
                        ? "bg-ff-brand-tint text-ff-brand-ink"
                        : "text-ff-ink-secondary hover:bg-ff-hover hover:text-ff-heading"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{category.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 border-t border-ff-border-subtle pt-2">
              <Button
                variant="secondary"
                size="sm"
                className="w-full text-[11px]"
                disabled={activeCount === 0}
                onClick={() => {
                  onClearAll();
                  setParticipantSearch("");
                  setTopicSearch("");
                  setCustomFrom("");
                  setCustomTo("");
                  setCustomExpanded(false);
                  setDateValidationError(null);
                }}
              >
                Clear All Filters
              </Button>
            </div>
          </div>

          {/* Right Active Filter Pane */}
          <div className="min-w-0 flex-1 bg-ff-elevated p-3">
            {activeCategory === "participants" ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center gap-2">
                  <SearchInput
                    aria-label="Search participant"
                    value={participantSearch}
                    onValueChange={setParticipantSearch}
                    placeholder="Search participant"
                    className="h-8 text-[12px]"
                    containerClassName="min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    disabled={!activeParticipant}
                    onClick={() => onSelectParticipant(null)}
                    className="shrink-0 text-[11px] font-medium text-ff-ink-muted hover:text-ff-heading disabled:opacity-40"
                  >
                    Clear all
                  </button>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Select participant filter"
                  className="ff-scroll-region mt-2.5 max-h-[224px] flex-1 space-y-1 pr-0.5"
                >
                  {isParticipantsPending ? (
                    <div className="space-y-2 py-2" aria-label="Loading participants">
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                    </div>
                  ) : isParticipantsError ? (
                    <ErrorState
                      title="Unable to load participants"
                      message={getUserFriendlyErrorMessage(participantsError)}
                      retrying={isParticipantsFetching}
                      onRetry={() => refetchParticipants()}
                    />
                  ) : directoryItems.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-ff-ink-muted">
                      No participants match your search
                    </p>
                  ) : (
                    directoryItems.map((participant) => {
                      const isSelected =
                        activeParticipant?.toLowerCase() ===
                        participant.name.toLowerCase();
                      return (
                        <button
                          key={participant.name}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onSelectParticipant(isSelected ? null : participant.name);
                          }}
                          className={cn(
                            "ff-motion-control flex w-full items-center justify-between gap-2 rounded-ff-sm px-2 py-1.5 text-left",
                            isSelected
                              ? "bg-ff-brand-tint/70 text-ff-heading"
                              : "hover:bg-ff-hover"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Avatar
                              name={participant.name}
                              color={participant.avatar_color}
                              shape="square"
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-[12px] font-medium text-ff-heading">
                                  {participant.name}
                                </p>
                                <span className="shrink-0 text-[10px] text-ff-ink-muted ff-tabular-time">
                                  ({participant.meeting_count})
                                </span>
                              </div>
                              {participant.email ? (
                                <p className="truncate text-[11px] text-ff-ink-muted">
                                  {participant.email}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                              isSelected
                                ? "border-ff-brand bg-ff-brand text-white"
                                : "border-ff-border-strong bg-ff-input"
                            )}
                          >
                            {isSelected ? <Check className="h-2.5 w-2.5" /> : null}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <p className="mt-2 border-t border-ff-border-subtle pt-2 text-[11px] text-ff-ink-muted">
                  Single-participant SQLite lookup ({directoryData?.total ?? 0} unique speakers).
                </p>
              </div>
            ) : null}

            {activeCategory === "topics" ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center gap-2">
                  <SearchInput
                    aria-label="Search topic"
                    value={topicSearch}
                    onValueChange={setTopicSearch}
                    placeholder="Search topic"
                    className="h-8 text-[12px]"
                    containerClassName="min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    disabled={!activeTopic}
                    onClick={() => onSelectTopic(null)}
                    className="shrink-0 text-[11px] font-medium text-ff-ink-muted hover:text-ff-heading disabled:opacity-40"
                  >
                    Clear all
                  </button>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Select topic filter"
                  className="ff-scroll-region mt-2.5 max-h-[224px] flex-1 space-y-1 pr-0.5"
                >
                  {isTopicsPending ? (
                    <div className="space-y-2 py-2" aria-label="Loading topics">
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                      <Skeleton className="h-9 w-full rounded-ff-sm" />
                    </div>
                  ) : isTopicsError ? (
                    <ErrorState
                      title="Unable to load topics"
                      message={getUserFriendlyErrorMessage(topicsError)}
                      retrying={isTopicsFetching}
                      onRetry={() => refetchTopics()}
                    />
                  ) : topicItems.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-ff-ink-muted">
                      No persisted key topics match your search
                    </p>
                  ) : (
                    topicItems.map((entry) => {
                      const isSelected =
                        activeTopic?.toLowerCase() === entry.topic.toLowerCase();
                      return (
                        <button
                          key={entry.topic}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onSelectTopic(isSelected ? null : entry.topic);
                          }}
                          className={cn(
                            "ff-motion-control flex w-full items-center justify-between gap-2 rounded-ff-sm px-2.5 py-2 text-left",
                            isSelected
                              ? "bg-ff-brand-tint/70 text-ff-heading"
                              : "hover:bg-ff-hover"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Hash
                              className="h-3.5 w-3.5 shrink-0 text-ff-brand-ink"
                              aria-hidden="true"
                            />
                            <span className="truncate text-[12px] font-medium text-ff-heading">
                              {entry.topic}
                            </span>
                            <span className="shrink-0 text-[10px] text-ff-ink-muted ff-tabular-time">
                              ({entry.meeting_count})
                            </span>
                          </div>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                              isSelected
                                ? "border-ff-brand bg-ff-brand text-white"
                                : "border-ff-border-strong bg-ff-input"
                            )}
                          >
                            {isSelected ? <Check className="h-2.5 w-2.5" /> : null}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <p className="mt-2 border-t border-ff-border-subtle pt-2 text-[11px] text-ff-ink-muted">
                  Persisted SQLite key topics ({topicsDirectoryData?.total ?? 0} topics).
                </p>
              </div>
            ) : null}

            {activeCategory === "date-range" ? (
              <div className="space-y-1">
                <p className="mb-1.5 px-1 text-[11px] text-ff-ink-muted">
                  Inclusive UTC calendar dates
                </p>
                {(
                  [
                    { key: "any", label: "Any Time", from: null, to: null },
                    {
                      key: "today",
                      label: "Today",
                      from: utcDaysAgoIso(0),
                      to: utcDaysAgoIso(0),
                    },
                    {
                      key: "7d",
                      label: "Last 7 Days",
                      from: utcDaysAgoIso(6),
                      to: utcDaysAgoIso(0),
                    },
                    {
                      key: "14d",
                      label: "Last 14 Days",
                      from: utcDaysAgoIso(13),
                      to: utcDaysAgoIso(0),
                    },
                    {
                      key: "30d",
                      label: "Last 30 Days",
                      from: utcDaysAgoIso(29),
                      to: utcDaysAgoIso(0),
                    },
                  ] as const
                ).map((preset) => {
                  const selected = !customExpanded && activePreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setCustomExpanded(false);
                        setDateValidationError(null);
                        onSelectDateRange(preset.from, preset.to);
                      }}
                      className="ff-motion-control flex w-full items-center justify-between rounded-ff-sm px-2.5 py-2 text-left text-[12px] text-ff-ink hover:bg-ff-hover hover:text-ff-heading"
                    >
                      <span>{preset.label}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-4 w-4 rounded-full border-2",
                          selected
                            ? "border-ff-brand bg-ff-brand/20 ring-2 ring-ff-brand/30"
                            : "border-ff-border-strong"
                        )}
                      />
                    </button>
                  );
                })}

                <div className="mt-2 border-t border-ff-border-subtle pt-2">
                  <button
                    type="button"
                    aria-expanded={customExpanded}
                    onClick={() => {
                      setDateValidationError(null);
                      setCustomExpanded((prev) => !prev);
                    }}
                    className="ff-motion-control flex w-full items-center justify-between rounded-ff-sm px-2.5 py-2 text-left text-[12px] font-medium text-ff-ink hover:bg-ff-hover hover:text-ff-heading"
                  >
                    <span>Custom Date Range</span>
                    <Calendar className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
                  </button>

                  {customExpanded ? (
                    <div className="mt-2 space-y-2.5 rounded-ff-sm border border-ff-border bg-ff-surface p-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="filter-date-from" className="ff-meta mb-1 block">
                            From (UTC)
                          </label>
                          <Input
                            id="filter-date-from"
                            type="date"
                            value={customFrom}
                            error={Boolean(dateValidationError)}
                            onChange={(e) => {
                              setCustomFrom(e.target.value);
                              setDateValidationError(null);
                            }}
                            className="h-8 px-2 text-[11px]"
                          />
                        </div>
                        <div>
                          <label htmlFor="filter-date-to" className="ff-meta mb-1 block">
                            To (UTC)
                          </label>
                          <Input
                            id="filter-date-to"
                            type="date"
                            value={customTo}
                            error={Boolean(dateValidationError)}
                            onChange={(e) => {
                              setCustomTo(e.target.value);
                              setDateValidationError(null);
                            }}
                            className="h-8 px-2 text-[11px]"
                          />
                        </div>
                      </div>
                      <FieldError message={dateValidationError} />
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setCustomFrom("");
                            setCustomTo("");
                            setDateValidationError(null);
                            onSelectDateRange(null, null);
                          }}
                        >
                          Clear range
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex-1"
                          onClick={handleApplyCustomDateRange}
                        >
                          Apply Date Range
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {activeCategory === "captured-from" ? (
              <div className="space-y-1.5">
                <p className="mb-2 text-[11px] font-medium text-ff-ink-muted">
                  Filter by persisted SQLite source (live bots/calendar omitted)
                </p>
                {!showCapturedFromSourceFilter ? (
                  <div className="rounded-ff-sm border border-ff-border bg-ff-surface p-3 text-[12px] text-ff-ink-secondary">
                    Already viewing <span className="font-medium text-ff-heading">Uploads</span>. Switch to{" "}
                    <span className="font-medium text-ff-heading">All Meetings</span> to compare Manual Notes and Seeded samples.
                  </div>
                ) : (
                  (
                    [
                      { value: null, label: "All Sources" },
                      { value: "uploaded" as const, label: "Uploaded Transcripts (.txt / .vtt)" },
                      { value: "manual" as const, label: "Manual Notes" },
                      { value: "seeded" as const, label: "Seeded Workspace Samples" },
                    ]
                  ).map((item) => {
                    const selected = (activeSource ?? null) === item.value;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onSelectSource(item.value)}
                        className={cn(
                          "ff-motion-control flex w-full items-center justify-between rounded-ff-sm px-2.5 py-2 text-left text-[12px]",
                          selected
                            ? "bg-ff-brand-tint text-ff-brand-ink font-medium"
                            : "text-ff-ink hover:bg-ff-hover hover:text-ff-heading"
                        )}
                      >
                        <span>{item.label}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-3.5 w-3.5 rounded-full border-2",
                            selected
                              ? "border-ff-brand bg-ff-brand"
                              : "border-ff-border-strong"
                          )}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            ) : null}

            {activeCategory === "hosted-by" ||
            activeCategory === "duration" ||
            activeCategory === "privacy" ? (
              <div className="flex h-full flex-col justify-between rounded-ff-sm border border-ff-border bg-ff-surface p-3.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-ff-heading">
                      {CATEGORIES.find((c) => c.id === activeCategory)?.label}
                    </span>
                    <Badge variant="neutral">Unavailable</Badge>
                  </div>
                  <p className="mt-2 text-[12px] leading-[1.5] text-ff-ink-secondary">
                    {activeCategory === "hosted-by"
                      ? "Host ownership filtering is unavailable because this single-user demo workspace does not track multi-user host accounts."
                      : activeCategory === "privacy"
                        ? "Visibility and team sharing ACLs are unavailable in the single-workspace assignment schema."
                        : "Duration range filtering is not exposed on the backend list endpoint and remains unavailable."}
                  </p>
                </div>
                <p className="mt-4 text-[11px] text-ff-ink-muted">
                  Use Participants, Date Range, or Captured From for database-backed queries.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

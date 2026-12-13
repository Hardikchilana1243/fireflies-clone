"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  Eye,
  ListFilter,
  Mic,
  User,
  Users,
} from "lucide-react";
import type { MeetingSource, Participant } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchInput,
} from "@/components/ui";
import { cn } from "@/lib/cn";

type FilterCategory =
  | "hosted-by"
  | "participants"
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
  { id: "date-range", label: "Date Range", icon: Calendar },
  { id: "duration", label: "Duration", icon: Clock },
  { id: "captured-from", label: "Captured From", icon: Mic },
  { id: "privacy", label: "Privacy", icon: Eye },
];

export type DatePresetKey = "any" | "today" | "7d" | "14d" | "30d" | "custom";

export interface FiltersPopoverProps {
  availableParticipants: Participant[];
  activeParticipant?: string;
  activeSource?: MeetingSource;
  activeDateFrom?: string;
  activeDateTo?: string;
  onSelectParticipant: (participantName: string | null) => void;
  onSelectSource: (source: MeetingSource | null) => void;
  onSelectDateRange: (dateFrom: string | null, dateTo: string | null) => void;
  onClearAll: () => void;
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Reference-matched two-pane Filters popover (`13-filters-host.webp`, `14-filters-date-range.webp`, `15-filters-participants.webp`). */
export function FiltersPopover({
  availableParticipants,
  activeParticipant,
  activeSource,
  activeDateFrom,
  activeDateTo,
  onSelectParticipant,
  onSelectSource,
  onSelectDateRange,
  onClearAll,
}: FiltersPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [activeCategory, setActiveCategory] =
    React.useState<FilterCategory>("participants");
  const [participantSearch, setParticipantSearch] = React.useState("");
  const [customFrom, setCustomFrom] = React.useState(activeDateFrom ?? "");
  const [customTo, setCustomTo] = React.useState(activeDateTo ?? "");
  const [customExpanded, setCustomExpanded] = React.useState(false);

  const uniqueParticipants = React.useMemo(() => {
    const byName = new Map<string, Participant>();
    for (const participant of availableParticipants) {
      const key = participant.name.trim().toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, participant);
      }
    }
    return Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [availableParticipants]);

  const filteredParticipants = uniqueParticipants.filter((p) => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.email?.toLowerCase().includes(q) ?? false)
    );
  });

  const activeCount =
    (activeParticipant ? 1 : 0) +
    (activeSource ? 1 : 0) +
    (activeDateFrom || activeDateTo ? 1 : 0);

  const activePreset: DatePresetKey = React.useMemo(() => {
    if (!activeDateFrom && !activeDateTo) return "any";
    const today = todayIso();
    if (activeDateFrom === today && activeDateTo === today) return "today";
    if (activeDateFrom === isoDaysAgo(7) && !activeDateTo) return "7d";
    if (activeDateFrom === isoDaysAgo(14) && !activeDateTo) return "14d";
    if (activeDateFrom === isoDaysAgo(30) && !activeDateTo) return "30d";
    return "custom";
  }, [activeDateFrom, activeDateTo]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
        <div className="flex min-h-[304px] flex-col sm:flex-row">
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

                <div className="ff-scroll-region mt-2.5 max-h-[212px] space-y-1 pr-0.5">
                  {filteredParticipants.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-ff-ink-muted">
                      No matching participants on this page
                    </p>
                  ) : (
                    filteredParticipants.map((participant) => {
                      const isChecked =
                        activeParticipant?.toLowerCase() ===
                        participant.name.toLowerCase();
                      return (
                        <button
                          key={participant.id}
                          type="button"
                          onClick={() => {
                            onSelectParticipant(isChecked ? null : participant.name);
                          }}
                          className={cn(
                            "ff-motion-control flex w-full items-center justify-between gap-2 rounded-ff-sm px-2 py-1.5 text-left",
                            isChecked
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
                              <p className="truncate text-[12px] font-medium text-ff-heading">
                                {participant.name}
                              </p>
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
                              "h-3.5 w-3.5 shrink-0 rounded-[3px] border",
                              isChecked
                                ? "border-ff-brand bg-ff-brand"
                                : "border-ff-border-strong bg-ff-input"
                            )}
                          />
                        </button>
                      );
                    })
                  )}
                </div>
                <p className="mt-2 border-t border-ff-border-subtle pt-2 text-[11px] text-ff-ink-muted">
                  Filters full backend database by single selected participant; Phase 13 adds full participant directory search.
                </p>
              </div>
            ) : null}

            {activeCategory === "date-range" ? (
              <div className="space-y-1">
                {(
                  [
                    { key: "any", label: "Any Time", from: null, to: null },
                    { key: "today", label: "Today", from: todayIso(), to: todayIso() },
                    { key: "7d", label: "Last 7 Days", from: isoDaysAgo(7), to: null },
                    { key: "14d", label: "Last 14 Days", from: isoDaysAgo(14), to: null },
                    { key: "30d", label: "Last 30 Days", from: isoDaysAgo(30), to: null },
                  ] as const
                ).map((preset) => {
                  const selected = !customExpanded && activePreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        setCustomExpanded(false);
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
                    onClick={() => setCustomExpanded((prev) => !prev)}
                    className="ff-motion-control flex w-full items-center justify-between rounded-ff-sm px-2.5 py-2 text-left text-[12px] font-medium text-ff-ink hover:bg-ff-hover hover:text-ff-heading"
                  >
                    <span>Custom Date Range</span>
                    <Calendar className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
                  </button>

                  {customExpanded ? (
                    <div className="mt-2 space-y-2 rounded-ff-sm border border-ff-border bg-ff-surface p-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="filter-date-from" className="ff-meta block mb-1">
                            From
                          </label>
                          <Input
                            id="filter-date-from"
                            type="date"
                            value={customFrom}
                            onChange={(e) => setCustomFrom(e.target.value)}
                            className="h-8 px-2 text-[11px]"
                          />
                        </div>
                        <div>
                          <label htmlFor="filter-date-to" className="ff-meta block mb-1">
                            To
                          </label>
                          <Input
                            id="filter-date-to"
                            type="date"
                            value={customTo}
                            onChange={(e) => setCustomTo(e.target.value)}
                            className="h-8 px-2 text-[11px]"
                          />
                        </div>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          onSelectDateRange(customFrom || null, customTo || null);
                        }}
                      >
                        Apply Date Range
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {activeCategory === "captured-from" ? (
              <div className="space-y-1.5">
                <p className="mb-2 text-[11px] font-medium text-ff-ink-muted">
                  Filter by persisted SQLite meeting source
                </p>
                {(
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
                          selected ? "border-ff-brand bg-ff-brand" : "border-ff-border-strong"
                        )}
                      />
                    </button>
                  );
                })}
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
                        : "Duration range filtering is not exposed on the backend list endpoint and is postponed cleanly."}
                  </p>
                </div>
                <p className="mt-4 text-[11px] text-ff-ink-muted">
                  Use Participants, Date Range, or Captured From for backend-verified queries.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

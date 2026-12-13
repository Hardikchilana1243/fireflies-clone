"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ListFilter, Search, Video } from "lucide-react";
import {
  Badge,
  Button,
  FilterChip,
  IconButton,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  notify,
} from "@/components/ui";

/** Phase 11 Meetings Library toolbar & content region foundation ready for Phase 12 REST rows. */
export function MeetingsLibraryFoundation() {
  const searchParams = useSearchParams();
  const activeSource = searchParams.get("source");
  const activeSearch = searchParams.get("search");
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest");

  const activeScopeLabel =
    activeSource === "uploaded"
      ? "Uploads"
      : activeSource === "manual"
        ? "Manual Notes"
        : "All Meetings";

  return (
    <div className="px-4 py-4 lg:px-6 lg:py-5">
      {/* Reference-matched Meetings Filter & Sort Toolbar (`notebook_08.png`) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ff-border-subtle pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            value={sortOrder}
            onValueChange={(value) => setSortOrder(value as "newest" | "oldest")}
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
                  "This toolbar trigger prepares the two-pane Filter popover connected to GET /api/v1/meetings.",
              })
            }
            className="h-[32px]"
          >
            Filters
          </Button>

          {activeSource ? (
            <Link href="/meetings">
              <FilterChip prefix="Source" label={activeScopeLabel} />
            </Link>
          ) : null}

          {activeSearch ? (
            <FilterChip prefix="Search" label={activeSearch} />
          ) : null}
        </div>

        <Tooltip content="Filter meetings by title (Phase 13)">
          <IconButton
            aria-label="Open local library search"
            variant="outline"
            onClick={() =>
              notify.info("Use the top search bar (Ctrl + K) or Phase 13 local filter")
            }
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </Tooltip>
      </div>

      {/* Phase 12 Meeting Rows Container Foundation */}
      <section
        aria-label="Meetings library content region"
        className="mt-5 rounded-ff-md border border-dashed border-ff-border-strong bg-ff-rail p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-ff-sm bg-ff-brand-tint text-ff-brand-hover"
              aria-hidden="true"
            >
              <Video className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="ff-heading-section text-ff-heading">
                  {activeScopeLabel} Workspace Ready
                </h2>
                <Badge variant="brand">Phase 11 Shell</Badge>
              </div>
              <p className="mt-1 max-w-2xl ff-body text-ff-ink-secondary">
                Workspace navigation, contextual library filtering ({activeScopeLabel}), top search
                focus, Capture menu, and responsive layouts are active. Database-backed meeting
                cards, participant avatar groups, date grouping, and Details drawer connect next
                in Phase 12.
              </p>
            </div>
          </div>

          <Link href="/meetings/1">
            <Button variant="secondary" size="sm">
              Preview Notepad Route
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

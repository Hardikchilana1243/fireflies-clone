"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileText, Files, Hash, Lock, Plus, Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton, SearchInput, Tooltip, notify } from "@/components/ui";

interface LibraryScopeItem {
  id: string;
  label: string;
  sourceParam: string | null;
  icon: "all" | "uploaded" | "manual";
}

const LIBRARY_SCOPE_ITEMS: LibraryScopeItem[] = [
  { id: "all", label: "All Meetings", sourceParam: null, icon: "all" },
  { id: "uploaded", label: "Uploads", sourceParam: "uploaded", icon: "uploaded" },
  { id: "manual", label: "Manual Notes", sourceParam: "manual", icon: "manual" },
];

const PLACEHOLDER_CHANNELS = [
  { id: "product-engineering", label: "Product & Engineering", locked: false },
  { id: "design-reviews", label: "Design Reviews", locked: false },
  { id: "executive-syncs", label: "Leadership Syncs", locked: true },
];

function ContextualSidebarInner() {
  const searchParams = useSearchParams();
  const activeSource = searchParams.get("source");
  const activeChannel = searchParams.get("channel");
  const [channelQuery, setChannelQuery] = React.useState("");

  const q = channelQuery.trim().toLowerCase();
  const visibleScopes = LIBRARY_SCOPE_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(q)
  );
  const visibleChannels = PLACEHOLDER_CHANNELS.filter((ch) =>
    ch.label.toLowerCase().includes(q)
  );

  const renderScopeIcon = (kind: LibraryScopeItem["icon"], isActive: boolean) => {
    const cls = cn(
      "h-4 w-4 shrink-0 stroke-[1.8]",
      isActive ? "text-ff-brand-hover" : "text-ff-ink-muted"
    );
    if (kind === "uploaded") return <Upload className={cls} aria-hidden="true" />;
    if (kind === "manual") return <FileText className={cls} aria-hidden="true" />;
    return <Files className={cls} aria-hidden="true" />;
  };

  return (
    <aside
      aria-label="Meetings contextual navigation"
      className="flex h-full flex-col border-r border-ff-border bg-ff-surface"
      style={{ width: "var(--ff-library-channels-width)" }}
    >
      {/* Top `56px` Search Channels Header (`notebook_11.png`) */}
      <div
        className="flex shrink-0 items-center px-3"
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <SearchInput
          aria-label="Search channels"
          value={channelQuery}
          onValueChange={setChannelQuery}
          placeholder="Search channels"
          className="h-8 bg-ff-input text-[12px]"
          containerClassName="w-full"
        />
      </div>

      {/* Scrollable Contextual Library Scopes & Placeholder Channels */}
      <div className="ff-scroll-region flex-1 px-2.5 py-3">
        <div className="space-y-1">
          {visibleScopes.map((item) => {
            const isActive =
              !activeChannel &&
              (item.sourceParam === null
                ? !activeSource
                : activeSource === item.sourceParam);
            const href = item.sourceParam
              ? `/meetings?source=${item.sourceParam}`
              : "/meetings";

            return (
              <Link
                key={item.id}
                href={href}
                aria-current={isActive ? "page" : undefined}
                data-active={isActive ? "true" : "false"}
                className={cn(
                  "ff-motion-control flex h-[34px] items-center gap-2.5 rounded-ff-sm px-2.5 ff-nav-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
                  isActive
                    ? "bg-ff-brand-tint text-ff-brand-hover font-medium"
                    : "text-ff-ink hover:bg-ff-neutral-active hover:text-ff-heading"
                )}
              >
                {renderScopeIcon(item.icon, isActive)}
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* All Channels Section (Visual structure matching `notebook_11.png` without fake DB ownership) */}
        <div className="mt-4 border-t border-ff-border-subtle pt-3.5">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="ff-meta font-semibold text-ff-ink-secondary">
              All channels
            </span>
            <Tooltip content="Channels are workspace placeholders" side="right">
              <IconButton
                aria-label="Channel creation placeholder info"
                variant="ghost"
                size="sm"
                className="h-6 w-6"
                onClick={() =>
                  notify.info("Channels are outside assignment scope", {
                    description:
                      "Use All Meetings, Uploads, or Manual Notes to organize meetings backed by SQLite.",
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </Tooltip>
          </div>

          <div className="space-y-0.5">
            {visibleChannels.map((ch) => {
              const isSelected = activeChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() =>
                    notify.info(`Channel "#${ch.label}" is a placeholder`, {
                      description:
                        "Channel sharing/folders are non-mandatory placeholders; viewing All Meetings keeps all DB meetings accessible.",
                    })
                  }
                  className={cn(
                    "ff-motion-control flex h-[32px] w-full items-center gap-2 rounded-ff-sm px-2.5 text-left ff-nav-label",
                    isSelected
                      ? "bg-ff-brand-tint text-ff-brand-hover"
                      : "text-ff-ink-secondary hover:bg-ff-neutral-active hover:text-ff-heading"
                  )}
                >
                  {ch.locked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-ff-ink-muted" aria-hidden="true" />
                  ) : (
                    <Hash className="h-3.5 w-3.5 shrink-0 text-ff-ink-muted" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{ch.label}</span>
                </button>
              );
            })}
            {visibleScopes.length === 0 && visibleChannels.length === 0 ? (
              <p className="px-2.5 py-2 ff-meta">No matching channels</p>
            ) : null}
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Contextual `260px` Meetings navigation drawer paired with the `56px` left icon rail (`notebook_08.png`). */
export function MeetingsContextualSidebar() {
  return (
    <React.Suspense
      fallback={
        <div
          className="h-full border-r border-ff-border bg-ff-surface"
          style={{ width: "var(--ff-library-channels-width)" }}
        />
      }
    >
      <ContextualSidebarInner />
    </React.Suspense>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, Files, Hash, Plus, Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button, SearchInput, notify } from "@/components/ui";

interface LibraryScopeItem {
  id: string;
  label: string;
  href: string;
  scopeMatch: string | null;
  sourceMatch: string | null;
  badge?: string;
  icon: "mine" | "all" | "voice-agents" | "uploaded";
}

const LIBRARY_SCOPE_ITEMS: LibraryScopeItem[] = [
  {
    id: "mine",
    label: "My Meetings",
    href: "/meetings?scope=mine",
    scopeMatch: "mine",
    sourceMatch: null,
    icon: "mine",
  },
  {
    id: "all",
    label: "All Meetings",
    href: "/meetings",
    scopeMatch: null,
    sourceMatch: null,
    icon: "all",
  },
  {
    id: "voice-agents",
    label: "Voice Agent Meetings",
    href: "/meetings?scope=voice-agents",
    scopeMatch: "voice-agents",
    sourceMatch: null,
    icon: "voice-agents",
  },
  {
    id: "uploaded",
    label: "Uploads",
    href: "/meetings?scope=uploads",
    scopeMatch: "uploads",
    sourceMatch: "uploaded",
    badge: "NEW",
    icon: "uploaded",
  },
];

function ContextualSidebarInner() {
  const searchParams = useSearchParams();
  const activeSource = searchParams.get("source");
  const activeScope = searchParams.get("scope");
  const [channelQuery, setChannelQuery] = React.useState("");

  const q = channelQuery.trim().toLowerCase();
  const visibleScopes = LIBRARY_SCOPE_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(q)
  );

  const renderScopeIcon = (kind: LibraryScopeItem["icon"], isActive: boolean) => {
    const cls = cn(
      "h-4 w-4 shrink-0 stroke-[1.8]",
      isActive ? "text-ff-brand-ink" : "text-ff-ink-muted"
    );
    if (kind === "mine") return <Hash className={cls} aria-hidden="true" />;
    if (kind === "voice-agents") return <Bot className={cls} aria-hidden="true" />;
    if (kind === "uploaded") return <Upload className={cls} aria-hidden="true" />;
    return <Files className={cls} aria-hidden="true" />;
  };

  return (
    <aside
      aria-label="Meetings contextual navigation"
      className="flex h-full flex-col border-r border-ff-border bg-ff-surface"
      style={{ width: "var(--ff-library-channels-width)" }}
    >
      {/* Top `56px` Search channels input (`06-my-meetings.webp`, `07-all-meetings.webp`) */}
      <div
        className="flex shrink-0 items-center border-b border-ff-border px-3"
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

      {/* Scrollable Contextual Library Scopes & All channels placeholder */}
      <div className="ff-scroll-region flex-1 px-2.5 py-3">
        <div className="space-y-1">
          {visibleScopes.map((item) => {
            const isActive =
              item.id === "uploaded"
                ? activeScope === "uploads" || (activeSource === "uploaded" && !activeScope)
                : item.scopeMatch !== null
                  ? activeScope === item.scopeMatch
                  : !activeScope && activeSource !== "uploaded";

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                data-active={isActive ? "true" : "false"}
                className={cn(
                  "ff-motion-control flex h-[34px] items-center gap-2.5 rounded-ff-sm px-2.5 ff-nav-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
                  isActive
                    ? "bg-ff-brand-tint text-ff-brand-ink font-medium"
                    : "text-ff-ink-secondary hover:bg-ff-hover hover:text-ff-heading"
                )}
              >
                {renderScopeIcon(item.icon, isActive)}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span className="shrink-0 rounded-ff-xs bg-ff-new-badge-bg px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wide text-ff-new-badge-text">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          {visibleScopes.length === 0 ? (
            <p className="px-2.5 py-2 ff-meta">No matching channels</p>
          ) : null}
        </div>

        {/* All channels section matching `06-my-meetings.webp` & `07-all-meetings.webp` */}
        <div className="mt-4 border-t border-ff-border-subtle pt-4">
          <div className="mb-3 px-2">
            <span className="ff-meta font-medium text-ff-ink-secondary">All channels</span>
          </div>

          <div className="flex flex-col items-center px-3 py-4 text-center">
            <Hash className="h-5 w-5 text-ff-ink-muted" aria-hidden="true" />
            <p className="mt-2 text-[12px] leading-[1.45] text-ff-ink-secondary">
              Create channels to organize your conversations
            </p>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Plus className="h-3.5 w-3.5" />}
              className="mt-3"
              onClick={() =>
                notify.info("Custom channels are workspace placeholders", {
                  description:
                    "Channel folders are outside the assignment schema; use All Meetings and Uploads for persisted SQLite filtering.",
                })
              }
            >
              Channel
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Contextual `260px` Meetings navigation drawer matching `06-my-meetings.webp` & `07-all-meetings.webp`. */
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

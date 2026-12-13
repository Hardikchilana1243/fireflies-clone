"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Bell, CheckCircle2, Database, Menu, Palette, Search } from "lucide-react";
import {
  Badge,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { CaptureMenu } from "./capture-menu";
import { GlobalSearchTriggerAndOverlay } from "./global-search-overlay";
import { getWorkspacePageTitle } from "./navigation-config";

export interface TopNavigationProps {
  onOpenMobileMenu: () => void;
  titleOverride?: string;
}

const DEMO_NOTIFICATIONS = [
  {
    id: "sqlite-ready",
    category: "Updates",
    title: "SQLite meetings database connected",
    description: "Seeded meetings, transcripts, summaries, chapters, and action items are active.",
    time: "Demo ready",
    icon: Database,
  },
  {
    id: "theme-system",
    category: "Updates",
    title: "Dark, Light & System themes available",
    description: "Switch theme anytime from Settings → Language & Appearance or Profile Menu.",
    time: "Phase 12B",
    icon: Palette,
  },
  {
    id: "api-status",
    category: "Workspace",
    title: "FastAPI REST API verified",
    description: "Live search, source filter, recency sort, pagination, and details drawer active.",
    time: "Active",
    icon: CheckCircle2,
  },
] as const;

/** Reference-matched `56px` Fireflies sticky top navigation bar (`07-all-meetings.webp`, `16-global-search-overlay.webp`, `22-notifications.webp`). */
export function TopNavigation({ onOpenMobileMenu, titleOverride }: TopNavigationProps) {
  const pathname = usePathname();
  const pageTitle = titleOverride ?? getWorkspacePageTitle(pathname);
  const [notifTab, setNotifTab] = React.useState<"all" | "updates" | "workspace">("all");

  const visibleNotifications = DEMO_NOTIFICATIONS.filter((item) => {
    if (notifTab === "updates") return item.category === "Updates";
    if (notifTab === "workspace") return item.category === "Workspace";
    return true;
  });

  return (
    <header
      className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-ff-border bg-ff-surface px-4 lg:px-5"
      style={{ height: "var(--ff-topbar-height)" }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <IconButton
          aria-label="Open workspace navigation"
          variant="ghost"
          size="sm"
          onClick={onOpenMobileMenu}
          className="lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <h1 className="truncate text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] text-ff-heading">
          {pageTitle}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <React.Suspense
          fallback={
            <IconButton aria-label="Open global search" variant="ghost" size="md" disabled>
              <Search className="h-[17px] w-[17px]" aria-hidden="true" />
            </IconButton>
          }
        >
          <GlobalSearchTriggerAndOverlay />
        </React.Suspense>

        <Tooltip content="Local SQLite workspace (no billing or external bot active)" side="bottom">
          <span className="hidden items-center gap-1.5 rounded-ff-sm border border-ff-border bg-ff-subcard px-2.5 py-1 text-[12px] font-medium text-ff-ink-secondary sm:inline-flex">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-ff-xs bg-ff-new-badge-bg text-[10px] font-semibold text-ff-new-badge-text">
              8
            </span>
            <span>Demo workspace</span>
          </span>
        </Tooltip>

        {/* Reference-matched Notifications Bell Popup (`22-notifications.webp`) */}
        <Popover>
          <Tooltip content="Workspace notifications (Placeholder)" side="bottom">
            <PopoverTrigger asChild>
              <IconButton
                aria-label="Notifications"
                variant="ghost"
                size="md"
                className="relative text-ff-ink-secondary hover:text-ff-heading"
              >
                <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-ff-danger"
                />
              </IconButton>
            </PopoverTrigger>
          </Tooltip>

          <PopoverContent align="end" className="w-[340px] overflow-hidden p-0">
            <div className="flex items-center justify-between gap-2 border-b border-ff-border px-3 py-2.5">
              <div className="flex items-center gap-1">
                {(["all", "updates", "workspace"] as const).map((tabKey) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setNotifTab(tabKey)}
                    className={cn(
                      "ff-motion-control rounded-ff-sm px-2 py-1 text-[12px] font-medium capitalize",
                      notifTab === tabKey
                        ? "bg-ff-neutral-active text-ff-heading"
                        : "text-ff-ink-muted hover:text-ff-heading"
                    )}
                  >
                    {tabKey}
                  </button>
                ))}
              </div>
              <Badge variant="neutral">Demo</Badge>
            </div>

            <div className="divide-y divide-ff-border-subtle">
              {visibleNotifications.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.id} className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-ff-hover">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-ff-sm bg-ff-brand-tint text-ff-brand-ink">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[12px] font-medium text-ff-heading">
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-ff-ink-muted">{item.time}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-[1.4] text-ff-ink-secondary">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-ff-border-subtle bg-ff-subcard px-3 py-2 text-[11px] text-ff-ink-muted">
              Notification feed is a local placeholder; live workspace notifications are outside scope.
            </div>
          </PopoverContent>
        </Popover>

        <CaptureMenu />
      </div>
    </header>
  );
}

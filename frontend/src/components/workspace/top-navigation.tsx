"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, CheckCircle2, Database, Menu, Palette, Search, X } from "lucide-react";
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

function GlobalSearchTriggerAndOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("search") ?? "";

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState(urlQuery);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery(urlQuery);
        setOpen(true);
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, urlQuery]);

  React.useEffect(() => {
    if (open) {
      const frame = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [open]);

  const applySearch = (nextQuery: string) => {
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
    setOpen(false);
  };

  return (
    <>
      <Tooltip content="Search meetings" shortcut="Ctrl + K" side="bottom">
        <IconButton
          aria-label="Open global search"
          variant="ghost"
          size="md"
          onClick={() => {
            setQuery(urlQuery);
            setOpen(true);
          }}
          className={cn(
            "text-ff-ink-secondary hover:text-ff-heading",
            urlQuery && "bg-ff-brand-tint text-ff-brand-ink"
          )}
        >
          <Search className="h-[17px] w-[17px]" aria-hidden="true" />
        </IconButton>
      </Tooltip>

      {/* Centered Global Search Overlay with dimmed backdrop (`16-global-search-overlay.webp`) */}
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global meeting title search"
          className="ff-motion-backdrop fixed inset-0 z-50 flex items-start justify-center px-4 pt-[72px]"
          style={{ backgroundColor: "var(--ff-backdrop)" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div
            className="ff-motion-dialog w-full max-w-[540px] overflow-hidden rounded-ff-lg border border-ff-border-strong bg-ff-elevated"
            style={{ boxShadow: "var(--ff-shadow-dialog)" }}
          >
            <form
              role="search"
              aria-label="Global meeting title search"
              onSubmit={(event) => {
                event.preventDefault();
                applySearch(query);
              }}
              className="flex items-center gap-2.5 px-4 py-3"
            >
              <Search className="h-4 w-4 shrink-0 text-ff-ink-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                aria-label="Search by title or keyword"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setOpen(false);
                  }
                }}
                placeholder="Search by title or keyword.."
                className="h-7 flex-1 bg-transparent ff-body text-ff-heading placeholder:text-ff-ink-disabled focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query ? (
                <IconButton
                  aria-label="Clear search query"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery("");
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
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-border-subtle bg-ff-subcard px-4 py-2 text-[11px] text-ff-ink-muted">
              <span>Press Enter to search persisted meeting titles · Esc to close</span>
              {urlQuery ? (
                <button
                  type="button"
                  onClick={() => applySearch("")}
                  className="font-medium text-ff-brand-ink hover:underline"
                >
                  Clear active search
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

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

"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderKanban,
  Layers,
  ListChecks,
  Menu,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { FirefliesBrandMark } from "./fred-mascot";
import { MEGA_MENUS, type MegaMenuId } from "./landing-data";

export interface LandingNavbarProps {
  scrolled: boolean;
}

const MENU_ITEM_ICONS: Record<string, React.ReactNode> = {
  "Meetings Library": <Layers className="h-4 w-4" aria-hidden="true" />,
  "Transcript Import": <Upload className="h-4 w-4" aria-hidden="true" />,
  "Meeting Notepad": <FileText className="h-4 w-4" aria-hidden="true" />,
  "Action Items Manager": <ListChecks className="h-4 w-4" aria-hidden="true" />,
  "Transcript Search": <Search className="h-4 w-4" aria-hidden="true" />,
  "AI Summaries": <Sparkles className="h-4 w-4" aria-hidden="true" />,
};

export function LandingNavbar({ scrolled }: LandingNavbarProps) {
  const [activeMenu, setActiveMenu] = React.useState<MegaMenuId | null>(null);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [expandedMobileMenu, setExpandedMobileMenu] = React.useState<MegaMenuId | null>(
    "product"
  );
  const navContainerRef = React.useRef<HTMLDivElement>(null);

  const activeConfig = React.useMemo(
    () => MEGA_MENUS.find((item) => item.id === activeMenu) ?? null,
    [activeMenu]
  );

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveMenu(null);
        setMobileOpen(false);
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(event.target as Node)
      ) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  const useLightHeader = scrolled && activeMenu === null && !mobileOpen;

  return (
    <div ref={navContainerRef} className="sticky top-0 z-40 w-full">
      <header
        className={cn(
          "w-full transition-colors duration-200",
          activeMenu !== null || mobileOpen
            ? "border-b border-white/10 bg-[#08080B] text-white"
            : useLightHeader
              ? "border-b border-black/10 bg-white/95 text-[#111827] shadow-sm backdrop-blur-md"
              : "bg-transparent text-white"
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Desktop Navigation */}
          <div className="flex items-center gap-7">
            <Link
              href="#top"
              onClick={() => setActiveMenu(null)}
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3] rounded-md px-1 py-0.5"
            >
              <FirefliesBrandMark />
              <span className="text-[19px] font-bold tracking-[-0.02em]">
                fireflies.ai
              </span>
              <span
                className={cn(
                  "hidden sm:inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                  useLightHeader
                    ? "bg-[#6E3FF3]/10 text-[#5B21B6]"
                    : "bg-white/12 text-white/80"
                )}
              >
                Clone
              </span>
            </Link>

            <nav aria-label="Primary landing navigation" className="hidden lg:flex items-center gap-1">
              {MEGA_MENUS.map((menu) => {
                const isOpen = activeMenu === menu.id;
                return (
                  <button
                    key={menu.id}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`megamenu-${menu.id}`}
                    onClick={() =>
                      setActiveMenu((prev) => (prev === menu.id ? null : menu.id))
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                      useLightHeader
                        ? isOpen
                          ? "bg-black/5 text-[#111827]"
                          : "text-[#374151] hover:text-[#111827]"
                        : isOpen
                          ? "bg-white/10 text-white"
                          : "text-white/85 hover:text-white"
                    )}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        isOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}

              <Link
                href="/meetings"
                onClick={() => setActiveMenu(null)}
                className={cn(
                  "rounded-md px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                  useLightHeader
                    ? "text-[#374151] hover:text-[#111827]"
                    : "text-white/85 hover:text-white"
                )}
              >
                Workspace
              </Link>
              <Link
                href="/tasks"
                onClick={() => setActiveMenu(null)}
                className={cn(
                  "rounded-md px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                  useLightHeader
                    ? "text-[#374151] hover:text-[#111827]"
                    : "text-white/85 hover:text-white"
                )}
              >
                Tasks
              </Link>
            </nav>
          </div>

          {/* Right: Demo-ready Auth & Primary Workspace CTAs */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/meetings"
              data-prepared-route="/login"
              title="Opens demo workspace directly (Login screen arrives in Phase 19B)"
              className={cn(
                "hidden sm:inline-flex rounded-md px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                useLightHeader
                  ? "text-[#5B21B6] hover:bg-[#6E3FF3]/8"
                  : "text-white/90 hover:text-white"
              )}
            >
              Login
            </Link>

            <Link
              href="/meetings/1"
              className={cn(
                "hidden md:inline-flex items-center rounded-[8px] px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                useLightHeader
                  ? "border border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F9FAFB]"
                  : "border border-white/25 bg-white/10 text-white hover:bg-white/18"
              )}
            >
              Sample Meeting
            </Link>

            <Link
              href="/meetings"
              data-prepared-route="/signup"
              className="ff-land-cta-primary inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Get Started</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className={cn(
                "inline-flex items-center justify-center rounded-md p-2 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                useLightHeader
                  ? "text-[#111827] hover:bg-black/5"
                  : "text-white hover:bg-white/10"
              )}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop 4-Column MegaMenu Dropdown */}
        {activeConfig ? (
          <div
            id={`megamenu-${activeConfig.id}`}
            role="region"
            aria-label={`${activeConfig.label} menu`}
            className="hidden lg:block border-t border-white/10 bg-[#08080B] text-white shadow-2xl"
          >
            <div className="mx-auto grid max-w-[1280px] grid-cols-4 gap-8 px-8 py-9">
              {activeConfig.columns.map((col) => (
                <div key={col.heading} className="space-y-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8E9E]">
                    {col.heading}
                  </p>
                  <ul className="space-y-2">
                    {col.items.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={() => setActiveMenu(null)}
                          className="group flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-[#A78BFA] group-hover:border-[#6E3FF3]/50 group-hover:text-white">
                            {MENU_ITEM_ICONS[item.label] ?? (
                              <FolderKanban className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[14px] font-medium text-white">
                                {item.label}
                              </span>
                              {item.badge ? (
                                <span className="rounded bg-[#6E3FF3]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                                  {item.badge}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-[12px] leading-snug text-[#9494A6]">
                              {item.description}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Mobile Navigation Drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-[#08080B] px-4 py-5 text-white lg:hidden max-h-[calc(100vh-112px)] overflow-y-auto"
          >
            <div className="space-y-2">
              {MEGA_MENUS.map((menu) => {
                const expanded = expandedMobileMenu === menu.id;
                return (
                  <div
                    key={menu.id}
                    className="rounded-lg border border-white/10 bg-white/[0.02]"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() =>
                        setExpandedMobileMenu((prev) =>
                          prev === menu.id ? null : menu.id
                        )
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-[15px] font-medium text-white"
                    >
                      <span>{menu.label}</span>
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 text-[#9494A6] transition-transform",
                          expanded && "rotate-90"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {expanded ? (
                      <div className="border-t border-white/10 px-4 py-3 space-y-3">
                        {menu.columns.map((col) => (
                          <div key={col.heading} className="space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8E8E9E]">
                              {col.heading}
                            </p>
                            {col.items.map((item) => (
                              <Link
                                key={item.label}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center justify-between rounded-md py-1.5 text-[14px] text-white/90 hover:text-white"
                              >
                                <span>{item.label}</span>
                                <ArrowRight className="h-3.5 w-3.5 text-[#9494A6]" aria-hidden="true" />
                              </Link>
                            ))}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}

              <div className="grid grid-cols-2 gap-2.5 pt-3">
                <Link
                  href="/meetings"
                  data-prepared-route="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-[8px] border border-white/15 bg-white/[0.04] px-4 py-2.5 text-[14px] font-medium text-white"
                >
                  Meetings Library
                </Link>
                <Link
                  href="/meetings/1"
                  onClick={() => setMobileOpen(false)}
                  className="ff-land-cta-primary inline-flex items-center justify-center rounded-[8px] px-4 py-2.5 text-[14px] font-semibold text-white"
                >
                  Open Notepad
                </Link>
              </div>
              <div className="pt-1 flex justify-between text-[13px] text-[#9494A6]">
                <Link href="/tasks" onClick={() => setMobileOpen(false)} className="hover:text-white">
                  Action Items →
                </Link>
                <Link href="/settings" onClick={() => setMobileOpen(false)} className="hover:text-white">
                  Settings →
                </Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>
    </div>
  );
}

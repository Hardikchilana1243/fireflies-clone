"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  Play,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { FredMascot, TwilightHorizonArt } from "./fred-mascot";
import {
  ROTATING_HERO_WORDS,
  SHOWCASE_TABS,
  type ShowcaseTab,
} from "./landing-data";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AnimatedHeroHeading() {
  const reducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const [wordIndex, setWordIndex] = React.useState(0);

  React.useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_HERO_WORDS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const activeWord = reducedMotion
    ? ROTATING_HERO_WORDS[0]
    : ROTATING_HERO_WORDS[wordIndex];

  return (
    <div className="mx-auto flex max-w-[820px] flex-col items-center text-center">
      <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
        <span className="text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[56px]">
          Meet Fred
        </span>
        <FredMascot size="md" className="ff-fred-float" />
      </div>

      <h1 className="mt-2 text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-[56px]">
        Your AI Teammate For{" "}
        <span
          key={activeWord}
          className="ff-word-animate inline-block bg-gradient-to-r from-[#E9D5FF] via-[#C4B5FD] to-[#A78BFA] bg-clip-text text-transparent"
          aria-live="polite"
        >
          {activeWord}
        </span>
      </h1>

      <p className="mt-4 max-w-[600px] text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
        Explore timestamped transcripts, synchronized playback, editable summaries, and persistent action items in an interactive SQLite-backed workspace.
      </p>
    </div>
  );
}

export function ProductShowcase() {
  const [activeTabId, setActiveTabId] = React.useState<ShowcaseTab["id"]>("library");
  const activeTab =
    SHOWCASE_TABS.find((t) => t.id === activeTabId) ?? SHOWCASE_TABS[0];

  return (
    <div
      id="showcase"
      className="relative mx-auto mt-12 w-full max-w-[1040px] scroll-mt-24 px-1"
    >
      <div className="ff-land-showcase-glow relative overflow-hidden rounded-[20px] p-4 sm:p-7">
        {/* Top Floating Fred Emblem + Switcher Header */}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-3">
            <FredMascot size="sm" />
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/40 p-1 backdrop-blur-md">
              {SHOWCASE_TABS.map((tab) => {
                const selected = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveTabId(tab.id)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors sm:text-[13px]",
                      selected
                        ? "bg-[#6E3FF3] text-white shadow-sm"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-w-[660px]">
            <h2 className="text-[19px] font-semibold tracking-tight text-white sm:text-[22px]">
              {activeTab.headline}
            </h2>
            <p className="mt-1 text-[13px] text-white/70 sm:text-[14px]">
              {activeTab.subline}
            </p>
          </div>
        </div>

        {/* Interactive Workspace Preview Frame */}
        <div className="mt-6 rounded-[14px] border border-white/12 bg-[#0D0D11]/95 p-4 text-left shadow-inner sm:p-6">
          {activeTabId === "library" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>Seeded Meetings Library (SQLite)</span>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/80">
                  8 seeded records · Recency sorted
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  {
                    id: 1,
                    title: "Engineering Weekly Standup",
                    meta: "45m · 4 participants · 38 segments",
                    badge: "5 action items",
                  },
                  {
                    id: 2,
                    title: "Client Discovery Call",
                    meta: "35m · 3 participants · 36 segments",
                    badge: "6 action items",
                  },
                  {
                    id: 3,
                    title: "Q1 Product Roadmap Review",
                    meta: "52m · 5 participants · 40 segments",
                    badge: "6 action items",
                  },
                  {
                    id: 4,
                    title: "Design System Critique",
                    meta: "30m · 4 participants · 32 segments",
                    badge: "5 action items",
                  },
                ].map((item) => (
                  <Link
                    key={item.id}
                    href={`/meetings/${item.id}`}
                    className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 transition-colors hover:border-[#6E3FF3]/60 hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-white group-hover:text-[#C4B5FD]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#9A9AAA]">
                        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.meta}</span>
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 rounded-md bg-[#6E3FF3]/20 px-2 py-1 text-[11px] font-medium text-[#C4B5FD]">
                      {item.badge}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {activeTabId === "transcript" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="text-[13px] font-semibold text-white">
                  Engineering Weekly Standup — Interactive Transcript Preview
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                  <Play className="h-3 w-3" aria-hidden="true" />
                  Simulated playback — 1.0x sync
                </span>
              </div>
              <div className="space-y-2.5">
                <div className="rounded-lg border border-[#6E3FF3]/60 bg-[#6E3FF3]/12 p-3">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#C4B5FD]">Maya Chen</span>
                    <span className="font-mono text-[#A78BFA]">00:08</span>
                  </div>
                  <p className="mt-1 text-[13px] text-white/90">
                    Database migrations and foreign-key enforcement passed across all seeded meetings. Let&apos;s verify transcript search highlighting next.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-white/85">Liam Patel</span>
                    <span className="font-mono text-[#9A9AAA]">00:26</span>
                  </div>
                  <p className="mt-1 text-[13px] text-white/75">
                    Action items sync cleanly between the Meeting Notepad and the standalone Tasks feed after reload.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {activeTabId === "summary" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                  <FileText className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>Overview &amp; Notes</span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-white/80">
                  Reviewed Phase 15 playback synchronization, verified SQLite foreign-key cascades, and prioritized dark/light theme parity.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                  <Clock className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>Timestamped Chapters</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-[12px] text-white/80">
                  <li className="flex justify-between">
                    <span>1. Sprint Status &amp; Blockers</span>
                    <span className="font-mono text-[#A78BFA]">00:00</span>
                  </li>
                  <li className="flex justify-between">
                    <span>2. Transcript Search Matching</span>
                    <span className="font-mono text-[#A78BFA]">04:15</span>
                  </li>
                  <li className="flex justify-between">
                    <span>3. Release Verification Plan</span>
                    <span className="font-mono text-[#A78BFA]">11:40</span>
                  </li>
                </ul>
              </div>
            </div>
          ) : null}

          {activeTabId === "tasks" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-white">
                  <ListChecks className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>Tracked Action Items (SQLite)</span>
                </span>
                <span className="text-[12px] text-[#9A9AAA]">Filter by status or priority</span>
              </div>
              {[
                {
                  done: true,
                  title: "Verify Alembic migrations and foreign keys",
                  owner: "Maya Chen · High priority",
                },
                {
                  done: false,
                  title: "Audit responsive breakpoints across desktop and mobile",
                  owner: "Liam Patel · Medium priority",
                },
              ].map((task) => (
                <div
                  key={task.title}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={cn(
                        "h-4 w-4 shrink-0",
                        task.done ? "text-emerald-400" : "text-white/35"
                      )}
                      aria-hidden="true"
                    />
                    <div>
                      <p
                        className={cn(
                          "text-[13px] font-medium",
                          task.done ? "text-white/55 line-through" : "text-white"
                        )}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11px] text-[#9A9AAA]">{task.owner}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Bottom Interactive Action Bar inside Showcase */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/45 px-4 py-2.5">
            <div className="flex items-center gap-2 text-[12px] text-[#A8A8B6]">
              <Search className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              <span>Ready to inspect live seeded meetings and full CRUD?</span>
            </div>
            <Link
              href={activeTab.href}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6E3FF3] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#7D52FF]"
            >
              <span>{activeTab.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section
      id="top"
      className="ff-land-hero-backdrop relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24"
    >
      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <AnimatedHeroHeading />

        {/* Dual Primary Hero CTAs */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/meetings"
            data-prepared-route="/signup"
            className="ff-land-cta-primary inline-flex w-full items-center justify-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-semibold text-white sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>Open Demo Workspace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/meetings/1"
            className="ff-land-cta-secondary-dark inline-flex w-full items-center justify-center rounded-[10px] px-6 py-3 text-[15px] font-medium text-white sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Explore Sample Meeting
          </Link>
        </div>

        <ProductShowcase />

        {/* Honest Workspace Telemetry Strip (replaces marketing logo strip) */}
        <div className="mt-14 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
            ARCFRONT FULL-STACK IMPLEMENTATION · REAL SQLITE PERSISTENCE
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[13px] font-semibold tracking-wide text-white/55 sm:text-[14px]">
            <span>8 SEEDED MEETINGS</span>
            <span className="hidden sm:inline text-white/25">•</span>
            <span>291 TRANSCRIPT SEGMENTS</span>
            <span className="hidden sm:inline text-white/25">•</span>
            <span>42 ACTION ITEMS</span>
            <span className="hidden sm:inline text-white/25">•</span>
            <span>NEXT.JS + FASTAPI</span>
          </div>
        </div>
      </div>

      {/* Atmospheric Twilight Silhouette Behind Hero Showcase Transition */}
      <TwilightHorizonArt className="pointer-events-none absolute inset-x-0 top-[290px] z-0 h-[210px] opacity-80 sm:top-[320px]" />
    </section>
  );
}

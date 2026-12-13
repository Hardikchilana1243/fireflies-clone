"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Database,
  FileCode2,
  FileText,
  Lock,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { FredMascot } from "./fred-mascot";
import {
  AUTOMATION_PILLARS,
  CAPABILITY_HIGHLIGHTS,
  INTEGRATION_CATEGORIES,
  KNOWLEDGE_FEATURES,
  REMEMBER_FEATURES,
  SECURITY_PILLARS,
  USE_CASE_CARDS,
} from "./landing-data";

export function FeatureSections() {
  const [activeRememberId, setActiveRememberId] = React.useState(
    REMEMBER_FEATURES[0].id
  );
  const [activeKnowledgeId, setActiveKnowledgeId] = React.useState(
    KNOWLEDGE_FEATURES[0].id
  );
  const useCasesScrollRef = React.useRef<HTMLDivElement>(null);

  const activeRemember =
    REMEMBER_FEATURES.find((item) => item.id === activeRememberId) ??
    REMEMBER_FEATURES[0];
  const activeKnowledge =
    KNOWLEDGE_FEATURES.find((item) => item.id === activeKnowledgeId) ??
    KNOWLEDGE_FEATURES[0];

  const scrollUseCases = (direction: "prev" | "next") => {
    const el = useCasesScrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "next" ? 340 : -340,
      behavior: "smooth",
    });
  };

  return (
    <>
      {/* 1. Remember & Never Re-Explain (Split Sticky-Style Showcase) */}
      <section
        id="features"
        className="ff-reveal mx-auto max-w-[1200px] scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-[540px]">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
            Fred Remembers. Never Re-Explain.
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[#A8A8B6]">
            Every transcript segment, participant turn, and summary revision stays organized and searchable in SQLite.
          </p>
        </div>

        <div className="mt-10 rounded-[20px] border border-white/10 bg-[#0D0D11] p-5 sm:p-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="space-y-3 lg:col-span-5">
            {REMEMBER_FEATURES.map((item) => {
              const active = item.id === activeRemember.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveRememberId(item.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                    active
                      ? "border-[#6E3FF3]/70 bg-white/[0.06]"
                      : "border-transparent bg-transparent hover:bg-white/[0.03]"
                  )}
                >
                  <p
                    className={cn(
                      "text-[15px] font-semibold",
                      active ? "text-white" : "text-white/75"
                    )}
                  >
                    {item.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#9494A6]">
                    {item.description}
                  </p>
                </button>
              );
            })}

            <div className="pt-2">
              <Link
                href="/meetings/1"
                className="ff-land-cta-primary inline-flex items-center gap-2 rounded-[9px] px-5 py-2.5 text-[14px] font-semibold text-white"
              >
                <span>Inspect Notepad Workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-8 lg:col-span-7 lg:mt-0">
            <div className="ff-land-feature-card-glow rounded-[18px] p-6 sm:p-8">
              <div className="rounded-2xl border border-white/15 bg-[#120D22]/85 p-5 shadow-2xl backdrop-blur-md sm:p-7">
                <p className="text-[18px] font-semibold text-white">
                  {activeRemember.previewTitle}
                </p>
                <p className="mt-1 text-[12px] text-[#A8A8C6]">
                  {activeRemember.previewDate}
                </p>

                <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
                  {activeRemember.bullets.map((b) => (
                    <div key={b.label} className="text-[13px] leading-relaxed">
                      <span className="font-semibold text-white">{b.label}: </span>
                      <span className="text-white/75">{b.text}</span>
                    </div>
                  ))}
                  <div className="h-3 w-3/4 rounded-full bg-white/10" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Knowledge & Search Section (Reversed Two-Column Showcase) */}
      <section className="ff-reveal mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
            Fred Finds Answers
          </h2>
          <p className="mx-auto mt-3 max-w-[540px] text-[16px] leading-relaxed text-[#A8A8B6]">
            Search across meeting titles, filter by participant or date range, and jump directly to highlighted transcript quotes.
          </p>
          <div className="mt-6">
            <Link
              href="/meetings"
              className="ff-land-cta-primary inline-flex items-center gap-2 rounded-[9px] px-5 py-2.5 text-[14px] font-semibold text-white"
            >
              <span>Search Seeded Meetings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-10 rounded-[20px] border border-white/10 bg-[#0D0D11] p-5 sm:p-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-7">
            <div className="ff-land-feature-card-glow rounded-[18px] p-6 sm:p-8">
              <div className="rounded-2xl border border-white/15 bg-[#121218]/90 p-5 shadow-2xl sm:p-6">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[14px] text-white">
                  <Search className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>{activeKnowledge.previewTitle}</span>
                </div>
                <p className="mt-3 text-[12px] text-[#9494A6]">
                  {activeKnowledge.previewDate}
                </p>
                <div className="mt-3 space-y-2.5">
                  {activeKnowledge.bullets.map((match) => (
                    <div
                      key={match.label}
                      className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                    >
                      <p className="text-[12px] font-semibold text-[#C4B5FD]">
                        {match.label}
                      </p>
                      <p className="mt-1 text-[13px] text-white/80">
                        {match.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-3 lg:col-span-5 lg:mt-0">
            {KNOWLEDGE_FEATURES.map((item) => {
              const active = item.id === activeKnowledge.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveKnowledgeId(item.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]",
                    active
                      ? "border-[#6E3FF3]/70 bg-white/[0.06]"
                      : "border-transparent bg-transparent hover:bg-white/[0.03]"
                  )}
                >
                  <p
                    className={cn(
                      "text-[15px] font-semibold",
                      active ? "text-white" : "text-white/75"
                    )}
                  >
                    {item.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#9494A6]">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Automation / Workflows Section */}
      <section
        id="automation"
        className="ff-reveal mx-auto max-w-[1200px] scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
            Fred Handles What&apos;s Next
          </h2>
          <p className="mx-auto mt-3 max-w-[560px] text-[16px] leading-relaxed text-[#A8A8B6]">
            Turn pasted or uploaded transcripts into structured summaries, chapters, key topics, and trackable tasks inside one workspace.
          </p>
          <div className="mt-6">
            <Link
              href="/tasks"
              className="ff-land-cta-primary inline-flex items-center gap-2 rounded-[9px] px-5 py-2.5 text-[14px] font-semibold text-white"
            >
              <span>Open Action Items Feed</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-12 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {AUTOMATION_PILLARS.map((pillar, idx) => {
            const icons = [Sparkles, Search, PlayCircle, CheckCircle2];
            const Icon = icons[idx % icons.length];
            return (
              <div key={pillar.title} className="space-y-2.5">
                <Icon className="h-5 w-5 text-[#A78BFA]" aria-hidden="true" />
                <h3 className="text-[16px] font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[#9494A6]">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Full-Width Cobalt Talk-To-Fred / Workspace Hub Banner */}
        <div className="ff-land-talk-band mt-14 overflow-hidden rounded-[22px] border border-white/15 px-6 py-12 text-center sm:px-10">
          <div className="mx-auto flex max-w-[640px] flex-col items-center">
            <FredMascot size="md" />
            <h3 className="mt-5 text-[28px] font-semibold tracking-tight text-white sm:text-[36px]">
              From Raw Transcripts To Clear Execution
            </h3>
            <p className="mt-2.5 text-[15px] text-white/80">
              Upload .vtt or .txt files, edit speaker turns inline, and verify every update persists across reloads.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/meetings"
                className="ff-land-cta-primary inline-flex items-center gap-2 rounded-[9px] px-5 py-2.5 text-[14px] font-semibold text-white"
              >
                <span>Open Meetings Library</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/settings"
                className="ff-land-cta-secondary-dark inline-flex items-center rounded-[9px] px-5 py-2.5 text-[14px] font-medium text-white"
              >
                Theme Preferences
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Use Cases Carousel ("One Fred. Many Roles.") */}
      <section className="ff-reveal mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
              One Workspace. Many Workflows.
            </h2>
            <p className="mt-2.5 text-[16px] text-[#A8A8B6]">
              Explore seeded calls spanning engineering, client discovery, product planning, and tasks.
            </p>
            <div className="mt-5">
              <Link
                href="/meetings"
                className="ff-land-cta-primary inline-flex items-center gap-2 rounded-[9px] px-5 py-2.5 text-[14px] font-semibold text-white"
              >
                <span>Browse All Meetings</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollUseCases("prev")}
              aria-label="Scroll workflows left"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollUseCases("next")}
              aria-label="Scroll workflows right"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={useCasesScrollRef}
          className="mt-8 flex snap-x gap-5 overflow-x-auto pb-3"
        >
          {USE_CASE_CARDS.map((card) => (
            <Link
              key={card.role}
              href={card.href}
              className="group min-w-[270px] flex-1 snap-start overflow-hidden rounded-[18px] border border-white/10 bg-[#121216] transition-colors hover:border-[#6E3FF3]/60"
            >
              <div
                className={cn(
                  "flex h-[180px] items-center justify-center bg-gradient-to-br p-6",
                  card.accent
                )}
              >
                <FredMascot size="lg" className="transition-transform duration-200 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <h3 className="text-[17px] font-semibold text-white group-hover:text-[#C4B5FD]">
                  {card.role}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#9494A6]">
                  {card.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Integrations & Supported Formats */}
      <section
        id="integrations"
        className="ff-reveal mx-auto max-w-[1200px] scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
            Built for Supported Formats &amp; Honest Scope
          </h2>
          <p className="mx-auto mt-3 max-w-[600px] text-[16px] text-[#A8A8B6]">
            Transcript ingestion and relational persistence work end-to-end; external live bots and OAuth connectors remain scoped as demo placeholders.
          </p>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATION_CATEGORIES.map((cat, idx) => {
            const icons = [Upload, FileText, Database, PlayCircle, Calendar, FileCode2];
            const Icon = icons[idx % icons.length];
            const isActive = cat.status === "Active";
            return (
              <div
                key={cat.title}
                className="rounded-2xl border border-white/10 bg-[#101014] p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#A78BFA]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-white/10 text-white/70"
                    )}
                  >
                    {cat.status}
                  </span>
                </div>
                <h3 className="mt-4 text-[17px] font-semibold text-white">
                  {cat.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#9494A6]">
                  {cat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Security & Local Persistence + Verified Highlights */}
      <section
        id="security"
        className="ff-reveal ff-land-security-glow scroll-mt-24 py-20"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[42px]">
              Relational Integrity &amp; Local Persistence
            </h2>
            <p className="mx-auto mt-3 max-w-[600px] text-[16px] text-white/75">
              Engineered with SQLite foreign-key enforcement, typed Pydantic contracts, and deterministic heuristic processing—without misleading compliance claims.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((item, idx) => {
              const icons = [Database, ShieldCheck, Lock, CheckCircle2];
              const Icon = icons[idx % icons.length];
              return (
                <div key={item.title} className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/45 text-emerald-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-white/70">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 3-Card Capability Row (matches Fireflies pre-FAQ dark card band without fake testimonials) */}
          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {CAPABILITY_HIGHLIGHTS.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-white/10 bg-[#0D0D11]/90 p-6"
              >
                <p className="text-[15px] font-semibold text-white">{card.title}</p>
                <p className="mt-0.5 text-[12px] text-[#9494A6]">{card.subtitle}</p>
                <p className="mt-4 text-[14px] leading-relaxed text-white/80">
                  {card.quote}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

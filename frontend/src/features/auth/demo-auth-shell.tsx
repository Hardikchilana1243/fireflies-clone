"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { DEFAULT_WORKSPACE_USER } from "@/components/workspace/navigation-config";
import { FirefliesBrandMark, FredMascot } from "@/features/landing/fred-mascot";
import { enterDemoSession } from "@/lib/demo-session";
import "./auth.css";

export interface DemoAuthShellProps {
  mode: "login" | "signup";
  heading: string;
  subtitle: string;
  primaryCtaLabel: string;
  switchPrompt: string;
  switchLinkLabel: string;
  switchHref: "/login" | "/signup";
  highlights?: string[];
}

export function DemoAuthShell({
  mode,
  heading,
  subtitle,
  primaryCtaLabel,
  switchPrompt,
  switchLinkLabel,
  switchHref,
  highlights,
}: DemoAuthShellProps) {
  const router = useRouter();

  const handleEnterWorkspace = () => {
    enterDemoSession();
    router.push("/meetings");
  };

  return (
    <div className="ff-auth-root flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-10">
      <div className="ff-auth-enter mx-auto w-full max-w-[1080px] overflow-hidden rounded-[20px] ff-auth-shell-card lg:grid lg:grid-cols-12">
        {/* Left Auth / Demo Onboarding Column */}
        <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 lg:p-12">
          <div>
            {/* Top Navigation & Brand Emblem Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                aria-label="Back to homepage"
                className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A8A8B6] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3] rounded-md px-1 py-0.5"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to homepage</span>
              </Link>

              <span className="inline-flex items-center rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#C4B5FD]">
                Unofficial Assignment Demo
              </span>
            </div>

            {/* Square Brand Tile matching reference auth layout */}
            <div className="mt-7 flex justify-center lg:justify-start">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-[#232428] shadow-sm">
                <FirefliesBrandMark className="h-6 w-6" />
              </div>
            </div>

            {/* Main Heading */}
            <div className="mt-6 text-center lg:text-left">
              <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[32px]">
                {heading}
              </h1>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#A8A8B6]">
                {subtitle}
              </p>
            </div>

            {/* Fictional Demo Identity Preview Card */}
            <div className="mt-6 rounded-xl border border-white/10 bg-[#1B1C20] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[12px] font-semibold text-white"
                    style={{ backgroundColor: DEFAULT_WORKSPACE_USER.avatarColor }}
                    aria-hidden="true"
                  >
                    {DEFAULT_WORKSPACE_USER.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-white">
                      {DEFAULT_WORKSPACE_USER.name}
                    </p>
                    <p className="truncate text-[12px] text-[#9494A6]">
                      {DEFAULT_WORKSPACE_USER.email}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  Demo Identity
                </span>
              </div>
              <p className="mt-2.5 text-[12px] leading-relaxed text-[#9494A6]">
                Shared demonstration workspace backed by local SQLite. No passwords, personal details, or real registration required.
              </p>
            </div>

            {/* Optional Signup Capability Highlights */}
            {highlights && highlights.length > 0 ? (
              <ul className="mt-4 space-y-2 text-[13px] text-[#D1D5DB]">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Primary Workspace Entry CTA */}
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleEnterWorkspace}
                className="ff-auth-primary-btn flex w-full items-center justify-center gap-2 rounded-[10px] px-5 py-3 text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                href="/meetings"
                onClick={() => enterDemoSession()}
                className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-white/12 bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3]"
              >
                <span>Open Demo Workspace directly</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Explicitly Unavailable OAuth Integration Options */}
            <div className="mt-6">
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/10" />
                <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-[#767686]">
                  External Providers Unavailable in Demo
                </span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Google OAuth is intentionally unavailable in this local demo"
                  className="flex w-full cursor-not-allowed items-center justify-between rounded-[9px] border border-white/10 bg-[#232426]/70 px-4 py-2.5 text-[13px] font-medium text-white/50"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white/75">
                      G
                    </span>
                    <span>Continue with Google</span>
                  </span>
                  <span className="rounded bg-white/8 px-2 py-0.5 text-[10px] font-medium text-[#9494A6]">
                    Unavailable
                  </span>
                </button>

                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Microsoft OAuth is intentionally unavailable in this local demo"
                  className="flex w-full cursor-not-allowed items-center justify-between rounded-[9px] border border-white/10 bg-[#232426]/70 px-4 py-2.5 text-[13px] font-medium text-white/50"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm bg-white/10 text-[10px] font-bold text-white/75">
                      M
                    </span>
                    <span>Continue with Microsoft</span>
                  </span>
                  <span className="rounded bg-white/8 px-2 py-0.5 text-[10px] font-medium text-[#9494A6]">
                    Unavailable
                  </span>
                </button>
              </div>
            </div>

            {/* Cross-Navigation Login <-> Signup */}
            <p className="mt-6 text-center text-[13px] text-[#9494A6] lg:text-left">
              {switchPrompt}{" "}
              <Link
                href={switchHref}
                className="font-semibold text-[#C4B5FD] underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3] rounded"
              >
                {switchLinkLabel}
              </Link>
            </p>
          </div>

          {/* Truthful Footer Strip matching reference bottom lock row */}
          <div className="mt-8 flex items-center justify-center gap-2 border-t border-white/8 pt-5 text-[11px] font-medium tracking-wide text-emerald-400/90 lg:justify-start">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>LOCAL SQLITE DEMO · NO CREDENTIALS COLLECTED · {mode === "login" ? "SIGN IN PREVIEW" : "ONBOARDING PREVIEW"}</span>
          </div>
        </div>

        {/* Right Showcase Illustration Column matching app.fireflies.ai/login */}
        <div className="hidden lg:flex lg:col-span-6 lg:flex-col lg:justify-between ff-auth-preview-pane p-10">
          <div className="flex items-center justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/35 px-3 py-1 text-[11px] font-medium text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              <span>8 Seeded Meetings Ready</span>
            </span>
          </div>

          <div className="mx-auto w-full max-w-[400px]">
            {/* Floating Notepad Card inspired by app.fireflies.ai/login right column */}
            <div className="rounded-2xl border border-white/14 bg-[#191A1E]/95 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[16px] font-semibold text-white">
                    Engineering Weekly Standup
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#9494A6]">
                    Seeded Call · 45m · 4 participants
                  </p>
                </div>
                <FredMascot size="sm" />
              </div>

              <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-[13px]">
                <p className="font-medium text-[#C4B5FD]">
                  Priorities: 00:00 – 10:12
                </p>
                <ul className="space-y-1.5 text-white/80">
                  <li>• Verify interactive playback synchronization &amp; search</li>
                  <li>• Persist summary edits &amp; action items in SQLite</li>
                </ul>
                <div className="h-2.5 w-4/5 rounded-full bg-white/10" />
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-white/12 bg-[#111215] px-3.5 py-2.5 text-[12px] text-[#A8A8B6]">
                <span>Open meeting workspace with synced transcript</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#6E3FF3] text-white">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6">
            <p className="text-[14px] leading-relaxed text-white/85">
              &ldquo;Explore interactive transcripts, simulated media playback, heuristic summaries, and task tracking immediately inside a shared SQLite evaluation workspace.&rdquo;
            </p>
            <div className="mt-3 flex items-center justify-between text-[12px] text-[#9494A6]">
              <span>Arcfront SDE Fullstack Assignment</span>
              <Link
                href="/meetings/1"
                onClick={() => enterDemoSession()}
                className="font-medium text-[#C4B5FD] hover:text-white"
              >
                Preview Sample Call →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

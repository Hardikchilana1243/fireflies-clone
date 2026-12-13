"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { FirefliesBrandMark } from "./fred-mascot";
import { FAQ_ITEMS, FOOTER_COLUMNS } from "./landing-data";

export function FAQSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section
      id="faq"
      className="ff-reveal border-t border-white/10 bg-[#101012] py-20 scroll-mt-24"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 lg:grid lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[40px]">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-[15px] text-[#9494A6]">
            Clear details on how this Arcfront Full-Stack Clone works, what is database-backed, and what stays intentionally scoped as a demo placeholder.
          </p>
        </div>

        <div className="mt-8 divide-y divide-white/10 border-t border-b border-white/10 lg:col-span-7 lg:mt-0">
          {FAQ_ITEMS.map((item, idx) => {
            const expanded = openIndex === idx;
            return (
              <div key={item.question} className="py-4">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`faq-panel-${idx}`}
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  className="flex w-full items-center justify-between gap-4 py-1 text-left text-[15px] font-medium text-white transition-colors hover:text-[#C4B5FD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3FF3] sm:text-[16px]"
                >
                  <span>{item.question}</span>
                  {expanded ? (
                    <X className="h-4 w-4 shrink-0 text-[#A78BFA]" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4 shrink-0 text-[#9494A6]" aria-hidden="true" />
                  )}
                </button>
                {expanded ? (
                  <div
                    id={`faq-panel-${idx}`}
                    className="mt-2.5 pr-8 text-[14px] leading-relaxed text-[#A8A8B6]"
                  >
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="ff-reveal bg-[#070709] px-4 py-16 sm:px-6 lg:px-8">
      <div className="ff-land-final-cta mx-auto max-w-[1160px] rounded-[22px] px-6 py-16 text-center sm:px-10 sm:py-20">
        <h2 className="text-[36px] font-semibold tracking-[-0.03em] text-white sm:text-[46px]">
          Work, Handled.
        </h2>
        <p className="mx-auto mt-3 max-w-[540px] text-[15px] leading-relaxed text-white/80 sm:text-[16px]">
          Import TXT/VTT transcripts, synchronize simulated playback, edit summaries, and manage persistent action items directly in SQLite.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/meetings"
            data-prepared-route="/signup"
            className="ff-land-cta-primary inline-flex w-full items-center justify-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-semibold text-white sm:w-auto"
          >
            <span>Open Demo Workspace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/meetings/1"
            className="ff-land-cta-secondary-dark inline-flex w-full items-center justify-center rounded-[10px] px-6 py-3 text-[15px] font-medium text-white sm:w-auto"
          >
            Explore Sample Meeting
          </Link>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#000000] py-16 text-white">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading} className="space-y-3.5">
              <p className="text-[14px] font-semibold text-white">{column.heading}</p>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-[#9494A6] transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Right Quick-Launch Workspace Card */}
          <div className="space-y-3.5">
            <p className="text-[14px] font-semibold text-white">Quick Launch</p>
            <div className="rounded-xl border border-white/12 bg-[#0D0D11] p-4">
              <p className="text-[12px] font-medium text-white">
                Direct Evaluator Access
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9494A6]">
                No signup gate required. Launch right into the seeded SQLite workspace.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  href="/meetings"
                  className={cn(
                    "inline-flex items-center justify-between rounded-md bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/[0.12]"
                  )}
                >
                  <span>/meetings</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex items-center justify-between rounded-md bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/[0.12]"
                >
                  <span>/tasks</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Educational Disclosure Bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <FirefliesBrandMark className="h-5 w-5" />
            <span className="text-[13px] text-[#9494A6]">
              © 2026 Fireflies.ai Clone — Arcfront SDE Fullstack Assignment.
            </span>
          </div>
          <p className="text-[12px] text-[#767686]">
            Unofficial educational project for demonstration only; not affiliated with Fireflies.ai Corp.
          </p>
        </div>
      </div>
    </footer>
  );
}

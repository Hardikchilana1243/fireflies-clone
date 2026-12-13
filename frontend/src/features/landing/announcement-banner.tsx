"use client";

import * as React from "react";
import Link from "next/link";
import { X } from "lucide-react";

export interface AnnouncementBannerProps {
  visible: boolean;
  onDismiss: () => void;
}

export function AnnouncementBanner({ visible, onDismiss }: AnnouncementBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Workspace announcement"
      className="relative z-50 flex min-h-[40px] w-full items-center justify-center bg-[#6E3FF3] px-10 py-2 text-center text-[13px] font-medium text-white"
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center rounded-[4px] bg-[#22C55E] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          DEMO
        </span>
        <span className="text-white/95">
          Interactive Fireflies Clone Workspace — 8 seeded meetings, synced transcripts &amp; tasks ready.
        </span>
        <Link
          href="/meetings"
          className="font-semibold text-white underline underline-offset-4 transition-opacity hover:opacity-85"
        >
          Open Workspace →
        </Link>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

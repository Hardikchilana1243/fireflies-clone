import * as React from "react";
import { cn } from "@/lib/cn";

/** Original geometric brand mark inspired by the Fireflies grid emblem. */
export function FirefliesBrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-6 shrink-0", className)}
    >
      <rect x="3" y="3" width="9" height="9" rx="2.5" fill="#F43F8E" />
      <rect x="15" y="3" width="9" height="9" rx="2.5" fill="#A855F7" />
      <rect x="3" y="15" width="9" height="9" rx="2.5" fill="#EC4899" />
      <path d="M15 15h4.5A4.5 4.5 0 0 1 24 19.5V24h-9v-9Z" fill="#7C3AED" opacity="0.85" />
    </svg>
  );
}

/** Original SVG mascot badge depicting a friendly violet AI teammate character. */
export function FredMascot({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dims =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-24 w-24"
        : "h-14 w-14";

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-full border border-white/20 bg-[#180c2e]/90 shadow-[0_10px_28px_rgba(110,63,243,0.45)]",
        dims,
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="h-[88%] w-[88%]">
        <defs>
          <linearGradient id="fred-body-grad" x1="14" y1="12" x2="50" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#5B21B6" />
          </linearGradient>
        </defs>
        {/* Antennae */}
        <path d="M23 17 L19 10" stroke="#A78BFA" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="18.5" cy="9.5" r="3" fill="#C4B5FD" />
        <path d="M41 17 L45 10" stroke="#A78BFA" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="45.5" cy="9.5" r="3" fill="#C4B5FD" />

        {/* Torso & Waving Arm */}
        <path
          d="M21 38c0-3 4-5 11-5s11 2 11 5v11c0 2.5-2 4-4.5 4h-13C23 53 21 51.5 21 49V38Z"
          fill="url(#fred-body-grad)"
        />
        <path
          d="M42 40c4-1 7-4.5 9.5-8.5"
          stroke="#9368F8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M22 41c-3.5 1.5-5.5 4-6.5 7"
          stroke="#7C3AED"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Head & Visor */}
        <rect x="16" y="15" width="32" height="24" rx="12" fill="url(#fred-body-grad)" />
        <rect x="20" y="19.5" width="24" height="15" rx="7.5" fill="#120E1D" />

        {/* Friendly Curved Eyes */}
        <path
          d="M25.5 27c1-2.2 3.2-2.2 4.2 0"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M34.3 27c1-2.2 3.2-2.2 4.2 0"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** Atmospheric twilight conifer ridge silhouette drawn as original layered vector paths. */
export function TwilightHorizonArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none w-full select-none", className)}
    >
      <path
        d="M0 140 L45 128 L72 135 L110 112 L145 126 L185 104 L220 120 L265 110 L315 130 L370 114 L420 128 L480 122 L540 135 L620 126 L700 132 L780 120 L850 131 L930 118 L1000 127 L1075 110 L1140 125 L1210 105 L1275 122 L1345 108 L1405 124 L1440 116 L1440 220 L0 220 Z"
        fill="#1E0728"
        opacity="0.72"
      />
      <path
        d="M0 162 L30 148 L55 156 L88 132 L118 150 L152 126 L186 146 L230 138 L275 154 L330 142 L390 156 L460 150 L535 162 L630 154 L725 160 L820 152 L910 158 L990 146 L1065 138 L1130 152 L1195 130 L1255 148 L1315 126 L1375 146 L1440 136 L1440 220 L0 220 Z"
        fill="#130219"
      />
      <rect y="185" width="1440" height="35" fill="#0B0310" />
    </svg>
  );
}

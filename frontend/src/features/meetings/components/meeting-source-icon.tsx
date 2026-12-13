"use client";

import { FileText, Monitor, Upload } from "lucide-react";
import type { MeetingSource } from "@/lib/api";
import { Tooltip } from "@/components/ui";
import { formatSourceLabel } from "../utils/format-meeting";

export interface MeetingSourceIconProps {
  source: MeetingSource;
}

/** Truthful subtle icon representing database `source` (`seeded`, `manual`, `uploaded`). */
export function MeetingSourceIcon({ source }: MeetingSourceIconProps) {
  const label = formatSourceLabel(source);

  const icon =
    source === "uploaded" ? (
      <Upload className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
    ) : source === "manual" ? (
      <FileText className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
    ) : (
      <Monitor className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
    );

  return (
    <Tooltip content={label} side="top">
      <span
        className="inline-flex shrink-0 items-center justify-center"
        aria-label={label}
      >
        {icon}
      </span>
    </Tooltip>
  );
}

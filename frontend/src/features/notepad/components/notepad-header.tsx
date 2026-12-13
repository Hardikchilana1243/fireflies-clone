"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Copy,
  Info,
  Link2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Share2,
  Trash2,
} from "lucide-react";
import type { MeetingDetail } from "@/lib/api";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Tooltip,
  notify,
} from "@/components/ui";
import { readLastMeetingsUrl } from "../utils/format-timestamp";

export interface NotepadHeaderProps {
  meeting: MeetingDetail;
  onOpenDetails: () => void;
  onEditMeeting: () => void;
  onDeleteMeeting: () => void;
  onRequestRegenerate: () => void;
  isSummaryMutationBusy?: boolean;
}

/** Reference-matched `52px` Fireflies Meeting Notepad top header (`notepad_04.png`, `search_07.png`). */
export function NotepadHeader({
  meeting,
  onOpenDetails,
  onEditMeeting,
  onDeleteMeeting,
  onRequestRegenerate,
  isSummaryMutationBusy = false,
}: NotepadHeaderProps) {
  const backHref = React.useSyncExternalStore(
    () => () => {},
    readLastMeetingsUrl,
    () => "/meetings"
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify.success("Meeting link copied", {
        description: "Shareable local route copied to clipboard.",
      });
    } catch {
      notify.info("Unable to access clipboard", {
        description: "Copy the URL directly from your browser address bar.",
      });
    }
  };

  return (
    <header
      aria-label="Meeting notepad header"
      className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-ff-border bg-ff-surface px-3 lg:px-4"
      style={{ height: "var(--ff-notepad-header-height)" }}
    >
      {/* Left: Back to Meetings Breadcrumb + Title Menu */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Link href={backHref} className="shrink-0">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Back to Meetings Library"
            leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            className="h-8 px-2 text-ff-ink-secondary hover:text-ff-heading"
          >
            <span className="hidden sm:inline"># All Meetings</span>
            <span className="sm:hidden">Meetings</span>
          </Button>
        </Link>

        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ff-ink-muted" aria-hidden="true" />

        <span
          title={meeting.title}
          className="min-w-0 truncate text-[13px] font-medium text-ff-heading"
        >
          {meeting.title}
        </span>

        <DropdownMenu>
          <Tooltip content="Meeting options" side="bottom">
            <DropdownMenuTrigger asChild>
              <IconButton
                aria-label="Open meeting title menu"
                variant="ghost"
                size="sm"
                className="shrink-0 text-ff-ink-muted hover:text-ff-heading"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
          </Tooltip>

          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuItem
              leadingIcon={<Info className="h-4 w-4" />}
              onSelect={onOpenDetails}
            >
              Meeting details
            </DropdownMenuItem>
            <DropdownMenuItem
              leadingIcon={<Copy className="h-4 w-4" />}
              onSelect={handleCopyLink}
            >
              Copy meeting link
            </DropdownMenuItem>
            <DropdownMenuItem
              leadingIcon={<RefreshCw className="h-4 w-4" />}
              disabled={isSummaryMutationBusy}
              onSelect={onRequestRegenerate}
            >
              Regenerate summary
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              leadingIcon={<Pencil className="h-4 w-4" />}
              onSelect={onEditMeeting}
            >
              Edit meeting &amp; participants
            </DropdownMenuItem>
            <DropdownMenuItem
              destructive
              leadingIcon={<Trash2 className="h-4 w-4" />}
              onSelect={onDeleteMeeting}
            >
              Delete meeting
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right: Details + Share Placeholder (`notepad_04.png`) */}
      <div className="flex shrink-0 items-center gap-2">
        <Tooltip content="View meeting metadata & participants" side="bottom">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenDetails}
            leadingIcon={<Info className="h-3.5 w-3.5 text-ff-ink-muted" />}
            className="h-8"
          >
            <span className="hidden sm:inline">Details</span>
          </Button>
        </Tooltip>

        <div className="inline-flex items-center overflow-hidden rounded-ff-sm bg-ff-brand">
          <button
            type="button"
            onClick={() =>
              notify.info("Meeting sharing is a permitted placeholder", {
                description:
                  "External sharing permissions require multi-user auth, outside this single-workspace scope.",
              })
            }
            className="ff-motion-control inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium text-white hover:bg-ff-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <span className="h-4 w-px bg-white/25" aria-hidden="true" />
          <Tooltip content="Copy meeting URL" side="bottom">
            <button
              type="button"
              aria-label="Copy meeting URL"
              onClick={handleCopyLink}
              className="ff-motion-control inline-flex h-8 w-8 items-center justify-center text-white hover:bg-ff-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}

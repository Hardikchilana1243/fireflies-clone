"use client";

import Link from "next/link";
import { Calendar, Clock, ExternalLink, FileText, Pencil, Users } from "lucide-react";
import type { MeetingListItem } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  ErrorState,
  Skeleton,
} from "@/components/ui";
import { getUserFriendlyErrorMessage } from "@/lib/api";
import { useMeetingDetail } from "../hooks/use-meetings";
import {
  formatDurationLabel,
  formatMeetingFullDateTime,
  formatSourceLabel,
} from "../utils/format-meeting";

export interface MeetingDetailsDrawerProps {
  selectedMeeting: MeetingListItem | null;
  onClose: () => void;
  onEditMeeting?: (meeting: MeetingListItem) => void;
}

/** Right-side `Details >` inspection drawer lazy-loading full metadata/summary via `GET /meetings/{id}`. */
export function MeetingDetailsDrawer({
  selectedMeeting,
  onClose,
  onEditMeeting,
}: MeetingDetailsDrawerProps) {
  const meetingId = selectedMeeting?.id ?? null;
  const { data: detail, isLoading, isError, error, refetch } = useMeetingDetail(meetingId);

  const active = detail ?? selectedMeeting;
  const participants = active?.participants ?? [];

  return (
    <Drawer
      open={selectedMeeting !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      side="right"
      modal
      width="var(--ff-details-drawer-width)"
      title={active?.title ?? "Meeting Details"}
      description={
        active
          ? `${formatMeetingFullDateTime(active.meeting_date)} · ${formatDurationLabel(active.duration_seconds)}`
          : undefined
      }
      footer={
        active ? (
          <div className="flex items-center justify-between gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <div className="flex items-center gap-2">
              {onEditMeeting ? (
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => {
                    onEditMeeting(active);
                    onClose();
                  }}
                >
                  Edit
                </Button>
              ) : null}
              <Link href={`/meetings/${active.id}`} onClick={onClose}>
                <Button
                  variant="primary"
                  size="sm"
                  trailingIcon={<ExternalLink className="h-3.5 w-3.5" />}
                >
                  Open Notepad
                </Button>
              </Link>
            </div>
          </div>
        ) : null
      }
    >
      {active ? (
        <div className="space-y-5">
          {/* Quick Metadata Grid */}
          <div className="grid grid-cols-2 gap-2.5 rounded-ff-sm border border-ff-border-subtle bg-ff-subcard p-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 ff-meta">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Date</span>
              </div>
              <p className="text-[12px] font-medium text-ff-heading ff-tabular-time">
                {formatMeetingFullDateTime(active.meeting_date)}
              </p>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 ff-meta">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Duration &amp; Source</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-medium text-ff-heading ff-tabular-time">
                  {formatDurationLabel(active.duration_seconds)}
                </span>
                <Badge variant="neutral">{formatSourceLabel(active.source)}</Badge>
              </div>
            </div>
          </div>

          {/* Description */}
          {active.description ? (
            <div>
              <h3 className="ff-form-label">Description</h3>
              <p className="mt-1.5 ff-body text-ff-ink-secondary">{active.description}</p>
            </div>
          ) : null}

          {/* Summary Overview Snapshot (Lazy Loaded via GET /meetings/{id}) */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 ff-form-label">
                <FileText className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
                <span>Meeting Summary</span>
              </h3>
              {detail?.summary ? (
                <Badge variant="brand">{detail.summary.source}</Badge>
              ) : null}
            </div>

            {isLoading && !detail ? (
              <div className="mt-2 space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-5/6" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            ) : isError ? (
              <div className="mt-2">
                <ErrorState
                  title="Could not load summary details"
                  message={getUserFriendlyErrorMessage(error)}
                  onRetry={() => refetch()}
                />
              </div>
            ) : detail?.summary?.overview ? (
              <p className="mt-1.5 ff-body text-ff-ink-secondary">{detail.summary.overview}</p>
            ) : (
              <p className="mt-1.5 ff-meta">No summary has been generated for this meeting yet.</p>
            )}
          </div>

          {/* Stats Strip when Detail Loaded */}
          {detail ? (
            <div className="flex flex-wrap gap-1.5 border-t border-ff-border-subtle pt-4">
              <Badge variant="neutral">
                {detail.transcript_segments.length} transcript turns
              </Badge>
              <Badge variant="neutral">{detail.action_items.length} action items</Badge>
              <Badge variant="neutral">{detail.chapters.length} chapters</Badge>
            </div>
          ) : null}

          {/* Participants Roster */}
          <div className="border-t border-ff-border-subtle pt-4">
            <h3 className="flex items-center gap-1.5 ff-form-label">
              <Users className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
              <span>Participants ({participants.length})</span>
            </h3>

            {participants.length === 0 ? (
              <p className="mt-2 ff-meta">No participants recorded for this meeting.</p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {participants.map((participant) => (
                  <li
                    key={participant.id}
                    className="flex items-center gap-2.5 rounded-ff-sm border border-ff-border-subtle px-2.5 py-2"
                  >
                    <Avatar
                      name={participant.name}
                      color={participant.avatar_color}
                      shape="circle"
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate ff-nav-label text-ff-heading">
                        {participant.name}
                      </p>
                      {participant.role || participant.email ? (
                        <p className="truncate ff-meta">
                          {[participant.role, participant.email].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}

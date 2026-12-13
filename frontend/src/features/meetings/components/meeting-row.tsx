"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { MeetingListItem } from "@/lib/api";
import { Avatar, Checkbox, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  formatDurationLabel,
  formatMeetingShortDate,
  formatMeetingTime,
} from "../utils/format-meeting";
import { MeetingRowActions } from "./meeting-row-actions";
import { MeetingSourceIcon } from "./meeting-source-icon";

export interface MeetingRowProps {
  meeting: MeetingListItem;
  selected: boolean;
  onToggleSelected: (meetingId: number, selected: boolean) => void;
  onOpenDetails: (meeting: MeetingListItem) => void;
  onEditMeeting: (meeting: MeetingListItem) => void;
  onDeleteMeeting: (meeting: MeetingListItem) => void;
}

const MAX_VISIBLE_PARTICIPANTS = 4;

/** Fireflies Notebook meeting card row displaying real metadata, participants, source, and hover actions. */
export function MeetingRow({
  meeting,
  selected,
  onToggleSelected,
  onOpenDetails,
  onEditMeeting,
  onDeleteMeeting,
}: MeetingRowProps) {
  const router = useRouter();

  const dateLabel = formatMeetingShortDate(meeting.meeting_date);
  const timeLabel = formatMeetingTime(meeting.meeting_date);
  const durationLabel = formatDurationLabel(meeting.duration_seconds);
  const participantCount = meeting.participants.length;
  const participantCountLabel =
    participantCount === 1 ? "1 participant" : `${participantCount} participants`;

  const visibleParticipants = meeting.participants.slice(0, MAX_VISIBLE_PARTICIPANTS);
  const overflowCount = Math.max(0, participantCount - visibleParticipants.length);
  const primaryColor = meeting.participants[0]?.avatar_color ?? "#5C6BC0";
  const rowHref = `/meetings/${meeting.id}`;

  return (
    <article
      aria-label={meeting.title}
      data-selected={selected ? "true" : "false"}
      onClick={() => router.push(rowHref)}
      className={cn(
        "ff-motion-control group relative flex min-h-[var(--ff-meeting-row-min-height)] cursor-pointer items-center justify-between gap-3 rounded-ff-md border px-4 py-3",
        selected
          ? "border-ff-border-active bg-ff-brand-tint/45"
          : "border-ff-border bg-ff-subcard hover:border-ff-border-strong hover:bg-ff-hover"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        {/* Square Meeting Avatar (36px) swapping smoothly to Selection Checkbox on hover/selected */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative flex h-[var(--ff-meeting-avatar-size)] w-[var(--ff-meeting-avatar-size)] shrink-0 items-center justify-center"
        >
          <Avatar
            name={meeting.title}
            initials={meeting.title.trim().slice(0, 1).toUpperCase() || "M"}
            color={primaryColor}
            shape="square"
            size="md"
            className={cn(
              "ff-motion-control transition-opacity",
              selected
                ? "opacity-0"
                : "opacity-100 group-hover:opacity-0 group-focus-within:opacity-0"
            )}
          />
          <div
            className={cn(
              "ff-motion-control absolute inset-0 flex items-center justify-center rounded-ff-sm border border-ff-border-strong bg-ff-surface transition-opacity",
              selected
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            )}
          >
            <Checkbox
              aria-label={`Select ${meeting.title}`}
              checked={selected}
              onCheckedChange={(checked) => onToggleSelected(meeting.id, checked === true)}
            />
          </div>
        </div>

        {/* Center Title, Source Icon, Timestamp, Duration & Participant Stack */}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={rowHref}
              title={meeting.title}
              onClick={(e) => e.stopPropagation()}
              className="truncate ff-row-title text-ff-heading hover:text-ff-brand-ink focus-visible:outline-none focus-visible:underline"
            >
              {meeting.title}
            </Link>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 text-ff-ink-muted"
              aria-hidden="true"
            />
            <MeetingSourceIcon source={meeting.source} />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 ff-meta ff-tabular-time">
            <span>{dateLabel}</span>
            {timeLabel ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{timeLabel}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{durationLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{participantCountLabel}</span>

            {participantCount > 0 ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="ml-1 inline-flex items-center -space-x-1.5"
                aria-label={`Participants: ${meeting.participants.map((p) => p.name).join(", ")}`}
              >
                {visibleParticipants.map((participant) => {
                  const tooltipLabel = participant.role
                    ? `${participant.name} · ${participant.role}`
                    : participant.name;
                  return (
                    <Tooltip key={participant.id} content={tooltipLabel} side="top">
                      <span className="inline-flex rounded-full ring-2 ring-ff-surface">
                        <Avatar
                          name={participant.name}
                          color={participant.avatar_color}
                          shape="circle"
                          size="sm"
                        />
                      </span>
                    </Tooltip>
                  );
                })}
                {overflowCount > 0 ? (
                  <Tooltip
                    content={meeting.participants
                      .slice(MAX_VISIBLE_PARTICIPANTS)
                      .map((p) => p.name)
                      .join(", ")}
                    side="top"
                  >
                    <span className="inline-flex h-[var(--ff-speaker-avatar-size)] w-[var(--ff-speaker-avatar-size)] shrink-0 items-center justify-center rounded-full border border-ff-border bg-ff-neutral-active text-[10px] font-semibold text-ff-ink-secondary ring-2 ring-ff-surface">
                      +{overflowCount}
                    </span>
                  </Tooltip>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <MeetingRowActions
        meeting={meeting}
        onOpenMeeting={() => router.push(rowHref)}
        onOpenDetails={() => onOpenDetails(meeting)}
        onEditMeeting={() => onEditMeeting(meeting)}
        onDeleteMeeting={() => onDeleteMeeting(meeting)}
      />
    </article>
  );
}

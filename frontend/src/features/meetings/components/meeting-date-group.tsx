"use client";

import type { MeetingListItem } from "@/lib/api";
import type { MeetingDateGroupData } from "../utils/format-meeting";
import { MeetingRow } from "./meeting-row";

export interface MeetingDateGroupProps {
  group: MeetingDateGroupData;
  selectedIds: Set<number>;
  onToggleSelected: (meetingId: number, selected: boolean) => void;
  onOpenDetails: (meeting: MeetingListItem) => void;
  onEditMeeting: (meeting: MeetingListItem) => void;
  onDeleteMeeting: (meeting: MeetingListItem) => void;
}

/** Chronological calendar date section (`Fri, Dec 11`) wrapping meeting row cards. */
export function MeetingDateGroup({
  group,
  selectedIds,
  onToggleSelected,
  onOpenDetails,
  onEditMeeting,
  onDeleteMeeting,
}: MeetingDateGroupProps) {
  return (
    <section aria-label={group.heading} className="space-y-2">
      <div className="flex items-center justify-between px-0.5 pt-1">
        <h2 className="text-[12px] leading-[1.4] font-medium text-ff-ink-muted">
          {group.heading}
        </h2>
        <span className="ff-meta text-[11px]">
          {group.meetings.length === 1 ? "1 meeting" : `${group.meetings.length} meetings`}
        </span>
      </div>
      <div className="space-y-2">
        {group.meetings.map((meeting) => (
          <MeetingRow
            key={meeting.id}
            meeting={meeting}
            selected={selectedIds.has(meeting.id)}
            onToggleSelected={onToggleSelected}
            onOpenDetails={onOpenDetails}
            onEditMeeting={onEditMeeting}
            onDeleteMeeting={onDeleteMeeting}
          />
        ))}
      </div>
    </section>
  );
}

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getMeetingDetail,
  listMeetings,
  meetingQueryKeys,
  type MeetingsListParams,
} from "@/lib/api";

/** Fetch paginated meetings from `GET /api/v1/meetings` via TanStack Query. */
export function useMeetingsList(filters: MeetingsListParams = {}) {
  return useQuery({
    queryKey: meetingQueryKeys.list(filters),
    queryFn: ({ signal }) => listMeetings(filters, signal),
    placeholderData: keepPreviousData,
  });
}

/** Lazy-fetch full meeting details (`GET /api/v1/meetings/{id}`) when inspecting a meeting drawer or Notepad. */
export function useMeetingDetail(meetingId: number | null) {
  return useQuery({
    queryKey: meetingQueryKeys.detail(meetingId ?? 0),
    queryFn: ({ signal }) => getMeetingDetail(meetingId as number, signal),
    enabled: meetingId !== null && meetingId > 0,
  });
}

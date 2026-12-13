"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getMeetingDetail,
  globalSearchMeetings,
  listMeetings,
  listParticipantsDirectory,
  listTopicsDirectory,
  meetingQueryKeys,
  type MeetingsListParams,
} from "@/lib/api";

/** Debounce rapid text input updates cleanly without extra packages. */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/** Fetch paginated meetings from `GET /api/v1/meetings` via TanStack Query. */
export function useMeetingsList(
  filters: MeetingsListParams = {},
  options?: { enabled?: boolean; keepPrevious?: boolean }
) {
  return useQuery({
    queryKey: meetingQueryKeys.list(filters),
    queryFn: ({ signal }) => listMeetings(filters, signal),
    enabled: options?.enabled ?? true,
    placeholderData: (options?.keepPrevious ?? true) ? keepPreviousData : undefined,
  });
}

/** Fetch distinct dataset-wide participants from `GET /api/v1/meetings/participants`. */
export function useParticipantsDirectory(search?: string, enabled = true) {
  return useQuery({
    queryKey: meetingQueryKeys.participants(search),
    queryFn: ({ signal }) => listParticipantsDirectory(search, 100, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Fetch distinct persisted key topics from `GET /api/v1/meetings/topics`. */
export function useTopicsDirectory(search?: string, enabled = true) {
  return useQuery({
    queryKey: meetingQueryKeys.topics(search),
    queryFn: ({ signal }) => listTopicsDirectory(search, 100, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Global search across titles and transcript content (`GET /api/v1/meetings/search`). */
export function useGlobalSearchMeetings(
  query: string,
  options?: { page?: number; pageSize?: number; enabled?: boolean }
) {
  const trimmed = query.trim();
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 8;
  return useQuery({
    queryKey: meetingQueryKeys.globalSearch(trimmed, page, pageSize),
    queryFn: ({ signal }) => globalSearchMeetings(trimmed, page, pageSize, signal),
    enabled: (options?.enabled ?? true) && trimmed.length > 0,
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

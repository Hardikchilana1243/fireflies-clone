import { apiRequest } from "./client";
import type {
  MeetingDetail,
  MeetingListResponse,
  MeetingsListParams,
  ParticipantDirectoryResponse,
} from "./types";

function normalizeMeetingFilters(filters: MeetingsListParams = {}): MeetingsListParams {
  return {
    ...(filters.search?.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.participant?.trim() ? { participant: filters.participant.trim() } : {}),
    ...(filters.source ? { source: filters.source } : {}),
    ...(filters.date_from ? { date_from: filters.date_from } : {}),
    ...(filters.date_to ? { date_to: filters.date_to } : {}),
    sort: filters.sort ?? "newest",
    page: filters.page ?? 1,
    page_size: filters.page_size ?? 20,
  };
}

/** Stable TanStack Query key factory prepared for Library reads and Phase 13–18 mutations. */
export const meetingQueryKeys = {
  all: ["meetings"] as const,
  lists: () => [...meetingQueryKeys.all, "list"] as const,
  list: (filters: MeetingsListParams = {}) =>
    [...meetingQueryKeys.lists(), normalizeMeetingFilters(filters)] as const,
  details: () => [...meetingQueryKeys.all, "detail"] as const,
  detail: (meetingId: number) => [...meetingQueryKeys.details(), meetingId] as const,
  participants: (search?: string) =>
    [...meetingQueryKeys.all, "participants", search?.trim().toLowerCase() ?? ""] as const,
};

/** Fetch paginated, sorted, filtered meetings from `GET /api/v1/meetings`. */
export function listMeetings(
  filters: MeetingsListParams = {},
  signal?: AbortSignal
): Promise<MeetingListResponse> {
  const clean = normalizeMeetingFilters(filters);
  return apiRequest<MeetingListResponse>("/meetings", {
    params: {
      search: clean.search,
      participant: clean.participant,
      source: clean.source,
      date_from: clean.date_from,
      date_to: clean.date_to,
      sort: clean.sort,
      page: clean.page,
      page_size: clean.page_size,
    },
    signal,
  });
}

/** Fetch full meeting payload (`GET /api/v1/meetings/{id}`) only when inspecting details or Notepad. */
export function getMeetingDetail(
  meetingId: number,
  signal?: AbortSignal
): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>(`/meetings/${meetingId}`, { signal });
}

/** Fetch distinct dataset-wide participants (`GET /api/v1/meetings/participants`) independent of page slice. */
export function listParticipantsDirectory(
  search?: string,
  limit = 100,
  signal?: AbortSignal
): Promise<ParticipantDirectoryResponse> {
  return apiRequest<ParticipantDirectoryResponse>("/meetings/participants", {
    params: {
      search: search?.trim() || undefined,
      limit,
    },
    signal,
  });
}

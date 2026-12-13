import { apiRequest } from "./client";
import type {
  GlobalSearchResponse,
  MeetingCreateRequest,
  MeetingDetail,
  MeetingListResponse,
  MeetingsListParams,
  MeetingUpdateRequest,
  ParticipantDirectoryResponse,
  TopicDirectoryResponse,
  TranscriptPasteImportRequest,
  TranscriptSegment,
  TranscriptSegmentCreateRequest,
  TranscriptSegmentUpdateRequest,
} from "./types";

function normalizeMeetingFilters(filters: MeetingsListParams = {}): MeetingsListParams {
  return {
    ...(filters.search?.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.participant?.trim() ? { participant: filters.participant.trim() } : {}),
    ...(filters.topic?.trim() ? { topic: filters.topic.trim() } : {}),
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
  topics: (search?: string) =>
    [...meetingQueryKeys.all, "topics", search?.trim().toLowerCase() ?? ""] as const,
  globalSearch: (query: string, page = 1, pageSize = 10) =>
    [
      ...meetingQueryKeys.all,
      "global-search",
      query.trim().toLowerCase(),
      page,
      pageSize,
    ] as const,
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
      topic: clean.topic,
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

/** Fetch distinct persisted key topics (`GET /api/v1/meetings/topics`). */
export function listTopicsDirectory(
  search?: string,
  limit = 100,
  signal?: AbortSignal
): Promise<TopicDirectoryResponse> {
  return apiRequest<TopicDirectoryResponse>("/meetings/topics", {
    params: {
      search: search?.trim() || undefined,
      limit,
    },
    signal,
  });
}

/** Search across meeting titles and transcript segment text (`GET /api/v1/meetings/search`). */
export function globalSearchMeetings(
  query: string,
  page = 1,
  pageSize = 10,
  signal?: AbortSignal
): Promise<GlobalSearchResponse> {
  return apiRequest<GlobalSearchResponse>("/meetings/search", {
    params: {
      q: query.trim(),
      page,
      page_size: pageSize,
    },
    signal,
  });
}

/** `POST /api/v1/meetings` — Create a manual meeting with optional participants. */
export function createMeeting(
  payload: MeetingCreateRequest
): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>("/meetings", {
    method: "POST",
    body: payload,
  });
}

/** `PATCH /api/v1/meetings/{id}` — Update meeting metadata and participants. */
export function updateMeeting(
  meetingId: number,
  payload: MeetingUpdateRequest
): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>(`/meetings/${meetingId}`, {
    method: "PATCH",
    body: payload,
  });
}

/** `DELETE /api/v1/meetings/{id}` — Delete meeting and cascade-remove owned records. */
export function deleteMeeting(meetingId: number): Promise<void> {
  return apiRequest<void>(`/meetings/${meetingId}`, {
    method: "DELETE",
  });
}

/** `POST /api/v1/meetings/import/text` — Import meeting from pasted transcript text. */
export function importMeetingText(
  payload: TranscriptPasteImportRequest
): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>("/meetings/import/text", {
    method: "POST",
    body: payload,
  });
}

/** `POST /api/v1/meetings/import/file` — Upload TXT/VTT transcript (`multipart/form-data`, browser sets boundary). */
export function importMeetingFile(formData: FormData): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>("/meetings/import/file", {
    method: "POST",
    body: formData,
  });
}

/** `GET /api/v1/meetings/{id}/transcript` — Fetch chronological transcript segments. */
export function listMeetingTranscript(
  meetingId: number,
  search?: string,
  signal?: AbortSignal
): Promise<TranscriptSegment[]> {
  return apiRequest<TranscriptSegment[]>(`/meetings/${meetingId}/transcript`, {
    params: { search: search?.trim() || undefined },
    signal,
  });
}

/** `POST /api/v1/meetings/{id}/transcript` — Add a speaker-attributed transcript segment. */
export function createTranscriptSegment(
  meetingId: number,
  payload: TranscriptSegmentCreateRequest
): Promise<TranscriptSegment> {
  return apiRequest<TranscriptSegment>(`/meetings/${meetingId}/transcript`, {
    method: "POST",
    body: payload,
  });
}

/** `PATCH /api/v1/meetings/{id}/transcript/{segmentId}` — Edit a transcript segment. */
export function updateTranscriptSegment(
  meetingId: number,
  segmentId: number,
  payload: TranscriptSegmentUpdateRequest
): Promise<TranscriptSegment> {
  return apiRequest<TranscriptSegment>(
    `/meetings/${meetingId}/transcript/${segmentId}`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

/** `DELETE /api/v1/meetings/{id}/transcript/{segmentId}` — Delete a transcript segment. */
export function deleteTranscriptSegment(
  meetingId: number,
  segmentId: number
): Promise<void> {
  return apiRequest<void>(`/meetings/${meetingId}/transcript/${segmentId}`, {
    method: "DELETE",
  });
}

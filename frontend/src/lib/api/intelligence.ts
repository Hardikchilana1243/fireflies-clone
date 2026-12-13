import { apiRequest } from "./client";
import type {
  ActionItem,
  ActionItemCreateRequest,
  ActionItemFeedParams,
  ActionItemFeedResponse,
  ActionItemUpdateRequest,
  ActionItemsListParams,
  IntelligenceRegenerateRequest,
  MeetingDetail,
  MeetingSummary,
  MeetingSummaryUpdateRequest,
} from "./types";

function normalizeActionItemFeedParams(
  params: ActionItemFeedParams = {}
): ActionItemFeedParams {
  return {
    status: params.status ?? "all",
    ...(params.source ? { source: params.source } : {}),
    ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    page: params.page ?? 1,
    page_size: params.page_size ?? 100,
  };
}

export const actionItemQueryKeys = {
  all: ["action-items"] as const,
  feeds: () => [...actionItemQueryKeys.all, "feed"] as const,
  feed: (params: ActionItemFeedParams = {}) =>
    [...actionItemQueryKeys.feeds(), normalizeActionItemFeedParams(params)] as const,
  byMeeting: (meetingId: number) =>
    [...actionItemQueryKeys.all, "meeting", meetingId] as const,
  detail: (actionItemId: number) =>
    [...actionItemQueryKeys.all, "detail", actionItemId] as const,
};

/** `PATCH /api/v1/meetings/{id}/summary` — Edit or create manual summary/notes. */
export function updateMeetingSummary(
  meetingId: number,
  payload: MeetingSummaryUpdateRequest
): Promise<MeetingSummary> {
  return apiRequest<MeetingSummary>(`/meetings/${meetingId}/summary`, {
    method: "PATCH",
    body: payload,
  });
}

/** `POST /api/v1/meetings/{id}/intelligence/regenerate` — Explicit heuristic regeneration. */
export function regenerateMeetingIntelligence(
  meetingId: number,
  payload: IntelligenceRegenerateRequest
): Promise<MeetingDetail> {
  return apiRequest<MeetingDetail>(`/meetings/${meetingId}/intelligence/regenerate`, {
    method: "POST",
    body: payload,
  });
}

/** `GET /api/v1/action-items` — Paginated cross-meeting action item feed. */
export function listAllActionItems(
  params: ActionItemFeedParams = {},
  signal?: AbortSignal
): Promise<ActionItemFeedResponse> {
  const clean = normalizeActionItemFeedParams(params);
  return apiRequest<ActionItemFeedResponse>("/action-items", {
    params: {
      status: clean.status,
      source: clean.source,
      search: clean.search,
      page: clean.page,
      page_size: clean.page_size,
    },
    signal,
  });
}

/** `GET /api/v1/meetings/{id}/action-items` — Action items for a single meeting. */
export function listMeetingActionItems(
  meetingId: number,
  params: ActionItemsListParams = {},
  signal?: AbortSignal
): Promise<ActionItem[]> {
  return apiRequest<ActionItem[]>(`/meetings/${meetingId}/action-items`, {
    params: {
      status: params.status,
      assignee_id: params.assignee_id,
    },
    signal,
  });
}

/** `POST /api/v1/meetings/{id}/action-items` — Create a new action item. */
export function createActionItem(
  meetingId: number,
  payload: ActionItemCreateRequest
): Promise<ActionItem> {
  return apiRequest<ActionItem>(`/meetings/${meetingId}/action-items`, {
    method: "POST",
    body: payload,
  });
}

/** `GET /api/v1/action-items/{id}` — Retrieve a single action item. */
export function getActionItem(
  actionItemId: number,
  signal?: AbortSignal
): Promise<ActionItem> {
  return apiRequest<ActionItem>(`/action-items/${actionItemId}`, { signal });
}

/** `PATCH /api/v1/action-items/{id}` — Update description, assignee, due date, or completion. */
export function updateActionItem(
  actionItemId: number,
  payload: ActionItemUpdateRequest
): Promise<ActionItem> {
  return apiRequest<ActionItem>(`/action-items/${actionItemId}`, {
    method: "PATCH",
    body: payload,
  });
}

/** `DELETE /api/v1/action-items/{id}` — Delete a persisted action item. */
export function deleteActionItem(actionItemId: number): Promise<void> {
  return apiRequest<void>(`/action-items/${actionItemId}`, {
    method: "DELETE",
  });
}

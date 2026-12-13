"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  actionItemQueryKeys,
  createActionItem,
  deleteActionItem,
  listAllActionItems,
  meetingQueryKeys,
  regenerateMeetingIntelligence,
  updateActionItem,
  updateMeetingSummary,
  type ActionItem,
  type ActionItemCreateRequest,
  type ActionItemFeedParams,
  type ActionItemUpdateRequest,
  type IntelligenceRegenerateRequest,
  type MeetingDetail,
  type MeetingSummaryUpdateRequest,
} from "@/lib/api";

/** Fetch paginated cross-meeting tasks (`GET /api/v1/action-items`). */
export function useActionItemFeed(
  params: ActionItemFeedParams = {},
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: actionItemQueryKeys.feed(params),
    queryFn: ({ signal }) => listAllActionItems(params, signal),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });
}

/** Persist manual summary overview/notes edits via `PATCH /api/v1/meetings/{id}/summary`. */
export function useUpdateSummaryMutation(meetingId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: MeetingSummaryUpdateRequest) =>
      updateMeetingSummary(meetingId, payload),
    onSuccess: (savedSummary) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(meetingId),
        (prev) => (prev ? { ...prev, summary: savedSummary } : prev)
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
      });
    },
  });
}

/** Trigger confirmed deterministic heuristic regeneration (`POST /api/v1/meetings/{id}/intelligence/regenerate`). */
export function useRegenerateIntelligenceMutation(meetingId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: IntelligenceRegenerateRequest) =>
      regenerateMeetingIntelligence(meetingId, payload),
    onSuccess: (updatedDetail) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(meetingId),
        updatedDetail
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
      });
    },
  });
}

/** Create a new persisted action item (`POST /api/v1/meetings/{id}/action-items`). */
export function useCreateActionItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingId,
      payload,
    }: {
      meetingId: number;
      payload: ActionItemCreateRequest;
    }) => createActionItem(meetingId, payload),
    onSuccess: (created: ActionItem) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(created.meeting_id),
        (prev) =>
          prev
            ? {
                ...prev,
                action_items: prev.action_items.some((t) => t.id === created.id)
                  ? prev.action_items
                  : [...prev.action_items, created],
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(created.meeting_id),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.byMeeting(created.meeting_id),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.feeds(),
      });
    },
  });
}

/** Update description, assignee, due date, or completion (`PATCH /api/v1/action-items/{id}`). */
export function useUpdateActionItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      actionItemId,
      payload,
    }: {
      actionItemId: number;
      payload: ActionItemUpdateRequest;
    }) => updateActionItem(actionItemId, payload),
    onSuccess: (updated: ActionItem) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(updated.meeting_id),
        (prev) =>
          prev
            ? {
                ...prev,
                action_items: prev.action_items.map((item) =>
                  item.id === updated.id ? updated : item
                ),
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(updated.meeting_id),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.byMeeting(updated.meeting_id),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.feeds(),
      });
    },
  });
}

/** Delete an action item (`DELETE /api/v1/action-items/{id}`). */
export function useDeleteActionItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      actionItemId,
    }: {
      actionItemId: number;
      meetingId: number;
    }) => deleteActionItem(actionItemId),
    onSuccess: (_void, variables) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(variables.meetingId),
        (prev) =>
          prev
            ? {
                ...prev,
                action_items: prev.action_items.filter(
                  (item) => item.id !== variables.actionItemId
                ),
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(variables.meetingId),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.byMeeting(variables.meetingId),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.feeds(),
      });
    },
  });
}

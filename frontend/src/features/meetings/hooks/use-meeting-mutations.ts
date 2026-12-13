"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  actionItemQueryKeys,
  createMeeting,
  createTranscriptSegment,
  deleteMeeting,
  deleteTranscriptSegment,
  importMeetingFile,
  importMeetingText,
  meetingQueryKeys,
  updateMeeting,
  updateTranscriptSegment,
  type MeetingCreateRequest,
  type MeetingDetail,
  type MeetingUpdateRequest,
  type TranscriptPasteImportRequest,
  type TranscriptSegmentCreateRequest,
  type TranscriptSegmentUpdateRequest,
} from "@/lib/api";

function invalidateGlobalLibraryAndTasks(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: meetingQueryKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: [...meetingQueryKeys.all, "participants"] });
  void queryClient.invalidateQueries({ queryKey: actionItemQueryKeys.feeds() });
}

/** Upload a UTF-8 `.txt`/`.vtt` transcript file via `POST /api/v1/meetings/import/file`. */
export function useImportMeetingFileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => importMeetingFile(formData),
    onSuccess: (created) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(created.id),
        created
      );
      invalidateGlobalLibraryAndTasks(queryClient);
    },
  });
}

/** Import pasted transcript text via `POST /api/v1/meetings/import/text`. */
export function useImportMeetingTextMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TranscriptPasteImportRequest) =>
      importMeetingText(payload),
    onSuccess: (created) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(created.id),
        created
      );
      invalidateGlobalLibraryAndTasks(queryClient);
    },
  });
}

/** Create a manual meeting via `POST /api/v1/meetings`. */
export function useCreateMeetingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: MeetingCreateRequest) => createMeeting(payload),
    onSuccess: (created) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(created.id),
        created
      );
      invalidateGlobalLibraryAndTasks(queryClient);
    },
  });
}

/** Update meeting metadata & participants via `PATCH /api/v1/meetings/{id}`. */
export function useUpdateMeetingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingId,
      payload,
    }: {
      meetingId: number;
      payload: MeetingUpdateRequest;
    }) => updateMeeting(meetingId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(updated.id),
        updated
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(updated.id),
      });
      void queryClient.invalidateQueries({
        queryKey: actionItemQueryKeys.byMeeting(updated.id),
      });
      invalidateGlobalLibraryAndTasks(queryClient);
    },
  });
}

/** Delete a meeting via `DELETE /api/v1/meetings/{id}` and clear caches. */
export function useDeleteMeetingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (meetingId: number) => deleteMeeting(meetingId),
    onSuccess: async (_void, meetingId) => {
      await queryClient.cancelQueries({ queryKey: meetingQueryKeys.detail(meetingId) });
      // Remove inactive detail cache immediately; active Notepad unmount handles its own active cache cleanly
      queryClient.removeQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
        type: "inactive",
      });
      queryClient.removeQueries({
        queryKey: actionItemQueryKeys.byMeeting(meetingId),
      });
      invalidateGlobalLibraryAndTasks(queryClient);
    },
  });
}

/** Add a transcript segment via `POST /api/v1/meetings/{id}/transcript`. */
export function useCreateTranscriptSegmentMutation(meetingId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TranscriptSegmentCreateRequest) =>
      createTranscriptSegment(meetingId, payload),
    onSuccess: (created) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(meetingId),
        (prev) =>
          prev
            ? {
                ...prev,
                transcript_segments: [...prev.transcript_segments, created].sort((a, b) =>
                  a.start_ms !== b.start_ms ? a.start_ms - b.start_ms : a.id - b.id
                ),
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
      });
    },
  });
}

/** Update a transcript segment via `PATCH /api/v1/meetings/{id}/transcript/{segmentId}`. */
export function useUpdateTranscriptSegmentMutation(meetingId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      segmentId,
      payload,
    }: {
      segmentId: number;
      payload: TranscriptSegmentUpdateRequest;
    }) => updateTranscriptSegment(meetingId, segmentId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(meetingId),
        (prev) =>
          prev
            ? {
                ...prev,
                transcript_segments: prev.transcript_segments
                  .map((seg) => (seg.id === updated.id ? updated : seg))
                  .sort((a, b) =>
                    a.start_ms !== b.start_ms ? a.start_ms - b.start_ms : a.id - b.id
                  ),
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
      });
    },
  });
}

/** Delete a transcript segment via `DELETE /api/v1/meetings/{id}/transcript/{segmentId}`. */
export function useDeleteTranscriptSegmentMutation(meetingId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (segmentId: number) => deleteTranscriptSegment(meetingId, segmentId),
    onSuccess: (_void, segmentId) => {
      queryClient.setQueryData<MeetingDetail>(
        meetingQueryKeys.detail(meetingId),
        (prev) =>
          prev
            ? {
                ...prev,
                transcript_segments: prev.transcript_segments.filter(
                  (seg) => seg.id !== segmentId
                ),
              }
            : prev
      );
      void queryClient.invalidateQueries({
        queryKey: meetingQueryKeys.detail(meetingId),
      });
    },
  });
}

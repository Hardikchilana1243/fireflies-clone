import * as React from "react";
import { MeetingNotepad, NotepadLoadingState } from "@/features/notepad";

async function MeetingDetailShell({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = await params;
  return <MeetingNotepad key={meetingId} rawMeetingId={meetingId} />;
}

export default function MeetingDetailPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  return (
    <React.Suspense fallback={<NotepadLoadingState />}>
      <MeetingDetailShell params={params} />
    </React.Suspense>
  );
}

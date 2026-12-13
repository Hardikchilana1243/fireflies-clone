import * as React from "react";
import { MeetingsLibraryFoundation } from "@/components/meetings/meetings-library-foundation";

export default function MeetingsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="px-6 py-5 ff-meta">Loading Meetings workspace...</div>
      }
    >
      <MeetingsLibraryFoundation />
    </React.Suspense>
  );
}

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Badge, Button } from "@/components/ui";

async function MeetingDetailShell({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = await params;

  return (
    <div className="flex min-h-dvh flex-col bg-ff-rail text-ff-ink">
      <header
        className="sticky top-0 z-20 flex items-center justify-between border-b border-ff-border bg-ff-surface px-4 lg:px-6"
        style={{ height: "var(--ff-notepad-header-height)" }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/meetings">
            <Button
              variant="ghost"
              size="sm"
              leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Meetings
            </Button>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
          <span className="truncate ff-nav-label text-ff-heading">
            Meeting #{meetingId}
          </span>
        </div>
        <Badge variant="brand">Notepad Foundation · Phase 14</Badge>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-6 py-10">
        <div className="w-full rounded-ff-md border border-ff-border bg-ff-surface p-6">
          <h1 className="ff-heading-meeting">Meeting Notepad Route (#{meetingId})</h1>
          <p className="mt-2 ff-body text-ff-ink-secondary">
            Dedicated standalone Notepad workspace route ready for Phase 14–17 (split Summary /
            Transcript panels, collapsible tool rail, interactive timestamp sync, action items, and
            docked bottom Media Player).
          </p>
          <div className="mt-5 border-t border-ff-border-subtle pt-4">
            <Link href="/meetings">
              <Button variant="secondary" size="sm">
                Back to Meetings Library
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function MeetingDetailPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-ff-rail ff-meta">
          Loading Meeting Notepad route...
        </div>
      }
    >
      <MeetingDetailShell params={params} />
    </React.Suspense>
  );
}

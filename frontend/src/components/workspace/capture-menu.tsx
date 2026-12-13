"use client";

import * as React from "react";
import {
  CalendarPlus,
  ChevronDown,
  FileText,
  Link2,
  Mic,
  Plus,
  Upload,
  Video,
} from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  notify,
} from "@/components/ui";

export type CaptureActionType = "upload" | "paste" | "manual";

export interface CaptureMenuProps {
  onSelectCaptureAction?: (action: CaptureActionType) => void;
}

/** Purple Fireflies `Capture v` dropdown matching `17-capture-menu.webp` with honest transcript creation entry points. */
export function CaptureMenu({ onSelectCaptureAction }: CaptureMenuProps) {
  const [liveDialogOpen, setLiveDialogOpen] = React.useState(false);

  const handleSelect = (action: CaptureActionType, label: string) => {
    if (onSelectCaptureAction) {
      onSelectCaptureAction(action);
      return;
    }
    notify.info(`${label} flow arrives in Phase 18`, {
      description:
        "Transcript TXT/VTT upload, paste, and manual meeting forms connect to FastAPI in Phase 18.",
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="primary"
            size="md"
            aria-label="Open Capture menu"
            leadingIcon={<Video className="h-4 w-4" />}
            trailingIcon={
              <span className="ml-0.5 inline-flex items-center border-l border-white/25 pl-2">
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
            }
            className="h-[34px] px-3"
          >
            Capture
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-[284px]">
          <DropdownMenuLabel>Create or Import Transcript</DropdownMenuLabel>
          <DropdownMenuItem
            leadingIcon={<Upload className="h-4 w-4" />}
            onSelect={() => handleSelect("upload", "Upload Transcript (.txt / .vtt)")}
          >
            Upload transcript (.txt / .vtt)
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<FileText className="h-4 w-4" />}
            onSelect={() => handleSelect("paste", "Paste Transcript")}
          >
            Paste transcript
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<Plus className="h-4 w-4" />}
            onSelect={() => handleSelect("manual", "Create Manual Meeting")}
          >
            Create manual meeting
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuLabel>Live Capture Placeholders</DropdownMenuLabel>
          <DropdownMenuItem
            leadingIcon={<Video className="h-4 w-4" />}
            onSelect={() => setLiveDialogOpen(true)}
          >
            Add to live meeting (Placeholder)
          </DropdownMenuItem>
          <DropdownMenuItem disabled leadingIcon={<CalendarPlus className="h-4 w-4" />}>
            Schedule new meeting (Placeholder)
          </DropdownMenuItem>
          <DropdownMenuItem disabled leadingIcon={<Mic className="h-4 w-4" />}>
            Start recording (Placeholder)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Reference-styled `Add to live meeting` placeholder modal (`21-live-meeting-dialog.webp`) */}
      <Dialog open={liveDialogOpen} onOpenChange={setLiveDialogOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle>Add to live meeting</DialogTitle>
              <Badge variant="neutral">Permitted Placeholder</Badge>
            </div>
            <DialogDescription>
              Live meeting bot capture and audio transcription are outside the assignment scope.
              Use TXT/VTT transcript upload or paste to create real meetings.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div>
              <label
                htmlFor="live-meeting-link-preview"
                className="ff-form-label mb-1.5 block text-ff-ink-secondary"
              >
                Meeting link
              </label>
              <div className="relative flex items-center">
                <Link2
                  className="pointer-events-none absolute left-3 h-4 w-4 text-ff-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="live-meeting-link-preview"
                  value="https://meet.example.com/demo-session (placeholder)"
                  readOnly
                  className="pl-9 text-ff-ink-muted"
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2 text-[12px] text-ff-ink-secondary">
              <span>Language: English (Global)</span>
              <span className="text-ff-ink-muted">Live bot disabled</span>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" size="sm" onClick={() => setLiveDialogOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setLiveDialogOpen(false);
                handleSelect("upload", "Upload Transcript (.txt / .vtt)");
              }}
            >
              Upload TXT/VTT Instead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

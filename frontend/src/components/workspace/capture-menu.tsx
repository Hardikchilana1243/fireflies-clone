"use client";

import * as React from "react";
import { Bot, ChevronDown, FileText, Mic, Plus, Upload, Video } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  notify,
} from "@/components/ui";

export type CaptureActionType = "upload" | "paste" | "manual";

export interface CaptureMenuProps {
  onSelectCaptureAction?: (action: CaptureActionType) => void;
}

/** Purple Fireflies `Capture v` split-style CTA menu from `notebook_02.png`. */
export function CaptureMenu({ onSelectCaptureAction }: CaptureMenuProps) {
  const handleSelect = (action: CaptureActionType, label: string) => {
    if (onSelectCaptureAction) {
      onSelectCaptureAction(action);
      return;
    }
    notify.info(`${label} flow arrives in Phase 18`, {
      description:
        "Workspace navigation is ready; transcript upload, paste, and manual meeting forms connect in Phase 18.",
    });
  };

  return (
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
        <DropdownMenuLabel>Create or Import Meeting</DropdownMenuLabel>
        <DropdownMenuItem
          leadingIcon={<Upload className="h-4 w-4" />}
          onSelect={() => handleSelect("upload", "Upload Transcript (.txt / .vtt)")}
        >
          Upload Transcript (.txt / .vtt)
        </DropdownMenuItem>
        <DropdownMenuItem
          leadingIcon={<FileText className="h-4 w-4" />}
          onSelect={() => handleSelect("paste", "Paste Transcript")}
        >
          Paste Transcript
        </DropdownMenuItem>
        <DropdownMenuItem
          leadingIcon={<Plus className="h-4 w-4" />}
          onSelect={() => handleSelect("manual", "New Manual Meeting")}
        >
          New Manual Meeting
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Permitted Placeholders</DropdownMenuLabel>
        <DropdownMenuItem disabled leadingIcon={<Bot className="h-4 w-4" />}>
          Invite Notetaker Bot (Placeholder)
        </DropdownMenuItem>
        <DropdownMenuItem disabled leadingIcon={<Mic className="h-4 w-4" />}>
          Live Browser Recording (Placeholder)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

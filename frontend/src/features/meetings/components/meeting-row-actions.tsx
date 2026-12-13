"use client";

import * as React from "react";
import { ChevronRight, ExternalLink, Info, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { MeetingListItem } from "@/lib/api";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Tooltip,
} from "@/components/ui";
import { cn } from "@/lib/cn";

export interface MeetingRowActionsProps {
  meeting: MeetingListItem;
  onOpenMeeting: () => void;
  onOpenDetails: () => void;
  onEditMeeting: () => void;
  onDeleteMeeting: () => void;
}

/** Reference-matched `[...] [Details >]` hover & focus-within controls for a meeting card. */
export function MeetingRowActions({
  meeting,
  onOpenMeeting,
  onOpenDetails,
  onEditMeeting,
  onDeleteMeeting,
}: MeetingRowActionsProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div
      data-menu-open={menuOpen ? "true" : "false"}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "ff-motion-control flex shrink-0 items-center gap-2 transition-opacity",
        "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100",
        menuOpen && "lg:opacity-100"
      )}
    >
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <Tooltip content="More actions" side="top">
          <DropdownMenuTrigger asChild>
            <IconButton
              aria-label={`More actions for ${meeting.title}`}
              variant="outline"
              size="md"
              className={cn(
                menuOpen && "border-ff-border-active bg-ff-brand-tint text-ff-brand-ink"
              )}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </DropdownMenuTrigger>
        </Tooltip>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem
            leadingIcon={<ExternalLink className="h-4 w-4" />}
            onSelect={onOpenMeeting}
          >
            Open meeting
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<Info className="h-4 w-4" />}
            onSelect={onOpenDetails}
          >
            Meeting details
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            leadingIcon={<Pencil className="h-4 w-4" />}
            onSelect={onEditMeeting}
          >
            Edit meeting
          </DropdownMenuItem>
          <DropdownMenuItem
            destructive
            leadingIcon={<Trash2 className="h-4 w-4" />}
            onSelect={onDeleteMeeting}
          >
            Delete meeting
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        variant="secondary"
        size="sm"
        aria-label={`View details for ${meeting.title}`}
        trailingIcon={<ChevronRight className="h-3.5 w-3.5 text-ff-ink-muted" />}
        onClick={onOpenDetails}
        className="h-[var(--ff-icon-btn-size)] px-2.5"
      >
        Details
      </Button>
    </div>
  );
}

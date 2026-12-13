"use client";

import {
  Bookmark,
  BookOpen,
  MessageSquare,
  Scissors,
  Search,
  type LucideIcon,
} from "lucide-react";
import { Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { NotepadToolId } from "../utils/safe-notes";

interface ToolItem {
  id: NotepadToolId;
  label: string;
  icon: LucideIcon;
  placeholder?: boolean;
}

const TOOL_ITEMS: ToolItem[] = [
  { id: "smart-search", label: "Smart Search", icon: Search },
  { id: "index", label: "Index", icon: BookOpen },
  { id: "soundbites", label: "Soundbites", icon: Scissors, placeholder: true },
  { id: "comments", label: "Comments", icon: MessageSquare, placeholder: true },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark, placeholder: true },
];

export interface NotepadToolRailProps {
  activeTool: NotepadToolId | null;
  onSelectTool: (tool: NotepadToolId) => void;
}

/** Reference-matched `48px` left collapsible tool rail (`notepad_04.png`, `search_07.png`). */
export function NotepadToolRail({ activeTool, onSelectTool }: NotepadToolRailProps) {
  return (
    <nav
      aria-label="Meeting tools"
      className="flex h-full shrink-0 flex-col items-center gap-1.5 border-r border-ff-border bg-ff-rail py-3"
      style={{ width: "var(--ff-notepad-rail-width)" }}
    >
      {TOOL_ITEMS.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;
        return (
          <Tooltip
            key={tool.id}
            content={tool.placeholder ? `${tool.label} (Placeholder)` : tool.label}
            side="right"
          >
            <button
              type="button"
              aria-label={tool.label}
              aria-pressed={isActive}
              onClick={() => onSelectTool(tool.id)}
              className={cn(
                "ff-motion-control relative flex h-8 w-8 items-center justify-center rounded-ff-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
                isActive
                  ? "bg-ff-brand-tint text-ff-brand-ink"
                  : "text-ff-ink-muted hover:bg-ff-hover hover:text-ff-heading"
              )}
            >
              <Icon className="h-4 w-4 stroke-[1.8]" aria-hidden="true" />
            </button>
          </Tooltip>
        );
      })}
    </nav>
  );
}

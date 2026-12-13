"use client";

import Link from "next/link";
import {
  BarChart2,
  Bot,
  Home,
  Layers,
  ListChecks,
  Mic,
  Settings,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/ui";
import type { NavIconKey, WorkspaceNavItem } from "./navigation-config";

const ICON_MAP: Record<NavIconKey, LucideIcon> = {
  home: Home,
  askfred: Bot,
  meetings: Video,
  tasks: ListChecks,
  "ai-skills": Sparkles,
  analytics: BarChart2,
  "voice-agents": Mic,
  integrations: Layers,
  settings: Settings,
};

export interface SidebarNavItemProps {
  item: WorkspaceNavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}

/** Reference-matched Fireflies sidebar link supporting expanded (`250px`) and collapsed (`56px`) modes. */
export function SidebarNavItem({
  item,
  active,
  collapsed,
  onNavigate,
}: SidebarNavItemProps) {
  const Icon = ICON_MAP[item.icon];

  const linkNode = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : "false"}
      className={cn(
        "ff-motion-control group flex items-center rounded-ff-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
        collapsed
          ? "mx-auto h-9 w-9 justify-center"
          : "h-[34px] w-full gap-2.5 px-2.5 ff-nav-label",
        active
          ? "bg-ff-brand-tint text-ff-brand-hover font-medium"
          : "text-ff-ink hover:bg-ff-neutral-active hover:text-ff-heading"
      )}
    >
      <Icon
        className={cn(
          "h-[17px] w-[17px] shrink-0 stroke-[1.8]",
          active
            ? "text-ff-brand-hover"
            : item.icon === "askfred"
              ? "text-ff-brand"
              : "text-ff-ink-muted group-hover:text-ff-heading"
        )}
        aria-hidden="true"
      />
      {!collapsed ? (
        <>
          <span className="ff-motion-sidebar-label min-w-0 flex-1 truncate">{item.label}</span>
          {item.badge ? (
            <span className="shrink-0 rounded-ff-xs bg-ff-success-tint px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wide text-ff-success">
              {item.badge}
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip content={item.label} side="right">
        {linkNode}
      </Tooltip>
    );
  }

  return linkNode;
}

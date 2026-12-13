"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Info, LogOut, Settings, User } from "lucide-react";
import {
  Avatar,
  Badge,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { API_BASE_URL } from "@/lib/constants";
import { DEFAULT_WORKSPACE_USER } from "./navigation-config";

export interface ProfileMenuProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

/** Fireflies top-left workspace & profile menu matching `notebook_02.png` / `notebook_11.png`. */
export function ProfileMenu({ collapsed = false, onNavigate }: ProfileMenuProps) {
  const router = useRouter();
  const [infoOpen, setInfoOpen] = React.useState(false);

  const triggerBtn = (
    <button
      type="button"
      aria-label="Open workspace and profile menu"
      className={cn(
        "ff-motion-control flex items-center rounded-ff-sm text-left hover:bg-ff-neutral-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring",
        collapsed ? "h-9 w-9 justify-center" : "min-w-0 flex-1 gap-2 px-1.5 py-1"
      )}
    >
      <Avatar
        name={DEFAULT_WORKSPACE_USER.name}
        initials="M"
        shape="square"
        color={DEFAULT_WORKSPACE_USER.avatarColor}
        className="h-7 w-7 shrink-0 text-[12px]"
      />
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate ff-nav-label font-medium text-ff-heading">
            {DEFAULT_WORKSPACE_USER.name}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ff-ink-muted" aria-hidden="true" />
        </>
      ) : null}
    </button>
  );

  return (
    <>
      <DropdownMenu>
        {collapsed ? (
          <Tooltip content={`${DEFAULT_WORKSPACE_USER.name} · Workspace`} side="right">
            <DropdownMenuTrigger asChild>{triggerBtn}</DropdownMenuTrigger>
          </Tooltip>
        ) : (
          <DropdownMenuTrigger asChild>{triggerBtn}</DropdownMenuTrigger>
        )}

        <DropdownMenuContent align="start" side="bottom" className="w-64">
          <DropdownMenuLabel className="py-2">
            <div className="flex items-center gap-2.5">
              <Avatar
                name={DEFAULT_WORKSPACE_USER.name}
                initials="M"
                shape="square"
                color={DEFAULT_WORKSPACE_USER.avatarColor}
                className="h-8 w-8 shrink-0 text-[12px]"
              />
              <div className="min-w-0">
                <p className="truncate ff-nav-label font-semibold text-ff-heading">
                  {DEFAULT_WORKSPACE_USER.name}
                </p>
                <p className="truncate text-[11px] font-normal text-ff-ink-muted">
                  {DEFAULT_WORKSPACE_USER.email}
                </p>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            leadingIcon={<User className="h-4 w-4" />}
            onSelect={() => {
              onNavigate?.();
              router.push("/settings?section=profile");
            }}
          >
            Profile (Demo User)
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<Settings className="h-4 w-4" />}
            onSelect={() => {
              onNavigate?.();
              router.push("/settings");
            }}
          >
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<Info className="h-4 w-4" />}
            onSelect={() => setInfoOpen(true)}
          >
            Workspace Information
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled leadingIcon={<LogOut className="h-4 w-4" />}>
            Sign out (Placeholder)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{DEFAULT_WORKSPACE_USER.workspaceName}</DialogTitle>
            <DialogDescription>
              Single-user default logged-in workspace mode for local &amp; hosted evaluation.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="rounded-ff-sm border border-ff-border bg-ff-rail p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="ff-meta">Active Profile</span>
                <span className="ff-nav-label text-ff-heading">{DEFAULT_WORKSPACE_USER.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="ff-meta">API Endpoint Base</span>
                <code className="rounded-ff-xs bg-ff-neutral-active px-1.5 py-0.5 text-[11px] text-ff-ink">
                  {API_BASE_URL}
                </code>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="ff-meta">Authentication</span>
                <Badge variant="neutral">Permitted Placeholder</Badge>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setInfoOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

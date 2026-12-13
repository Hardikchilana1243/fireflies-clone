"use client";

import * as React from "react";
import { PanelLeftClose, PanelLeftOpen, UserPlus } from "lucide-react";
import { cn } from "@/lib/cn";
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
  Drawer,
  IconButton,
  Input,
  Tooltip,
  notify,
} from "@/components/ui";
import {
  BOTTOM_NAV_ITEMS,
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
  type WorkspaceNavItem,
} from "./navigation-config";
import { ProfileMenu } from "./profile-menu";
import { SidebarNavItem } from "./sidebar-nav-item";

export interface WorkspaceSidebarProps {
  pathname: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

function isNavItemActive(item: WorkspaceNavItem, pathname: string): boolean {
  return item.matchPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

interface SidebarContentProps {
  pathname: string;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onOpenInvite: () => void;
  showCollapseToggle?: boolean;
}

function SidebarContent({
  pathname,
  collapsed,
  onToggleCollapse,
  onNavigate,
  onOpenInvite,
  showCollapseToggle = true,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      {/* Top Workspace Profile Header (`56px`) */}
      <div
        className={cn(
          "flex shrink-0 items-center border-b border-transparent",
          collapsed ? "justify-center px-2" : "justify-between gap-1 px-2.5"
        )}
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <ProfileMenu collapsed={collapsed} onNavigate={onNavigate} />
        {showCollapseToggle && !collapsed && onToggleCollapse ? (
          <Tooltip content="Collapse sidebar" side="right">
            <IconButton
              aria-label="Collapse sidebar"
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
        ) : null}
      </div>

      {/* Primary & Secondary Navigation Groups */}
      <nav
        aria-label="Workspace primary navigation"
        className={cn("flex-1 overflow-y-auto py-2", collapsed ? "px-1.5" : "px-2.5")}
      >
        {showCollapseToggle && collapsed && onToggleCollapse ? (
          <div className="mb-1.5">
            <Tooltip content="Expand sidebar" side="right">
              <IconButton
                aria-label="Expand sidebar"
                variant="ghost"
                size="sm"
                onClick={onToggleCollapse}
                className="mx-auto flex h-9 w-9"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </Tooltip>
          </div>
        ) : null}
        <div className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              active={isNavItemActive(item, pathname)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        <div className="my-3.5 border-t border-ff-border-subtle pt-3.5">
          <div className="space-y-1">
            {SECONDARY_NAV_ITEMS.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                active={isNavItemActive(item, pathname)}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </nav>

      {/* Bottom Pinned Group: Invite, Integrations & Settings */}
      <div
        className={cn(
          "mt-auto border-t border-ff-border-subtle py-2.5",
          collapsed ? "px-1.5" : "px-2.5"
        )}
      >
        <div className="space-y-1">
          {collapsed ? (
            <Tooltip content="Invite teammates" side="right">
              <button
                type="button"
                aria-label="Invite teammates"
                onClick={onOpenInvite}
                className="ff-motion-control mx-auto flex h-9 w-9 items-center justify-center rounded-ff-sm text-ff-ink-muted hover:bg-ff-hover hover:text-ff-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
              >
                <UserPlus className="h-[17px] w-[17px] stroke-[1.8]" aria-hidden="true" />
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                onOpenInvite();
              }}
              className="ff-motion-control flex h-[34px] w-full items-center gap-2.5 rounded-ff-sm px-2.5 ff-nav-label text-ff-ink-secondary hover:bg-ff-hover hover:text-ff-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
            >
              <UserPlus className="h-[17px] w-[17px] shrink-0 stroke-[1.8] text-ff-ink-muted" aria-hidden="true" />
              <span className="truncate">Invite teammates</span>
            </button>
          )}
          {BOTTOM_NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              active={isNavItemActive(item, pathname)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Main Fireflies workspace sidebar (`250px` expanded / `56px` collapsed rail on desktop, modal Drawer <1024px). */
export function WorkspaceSidebar({
  pathname,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
}: WorkspaceSidebarProps) {
  const [inviteOpen, setInviteOpen] = React.useState(false);

  return (
    <>
      <aside
        aria-label="Workspace sidebar"
        data-state={collapsed ? "collapsed" : "expanded"}
        className="ff-motion-sidebar hidden h-full shrink-0 border-r border-ff-border bg-ff-rail lg:block"
        style={{
          width: collapsed
            ? "var(--ff-workspace-rail-width)"
            : "var(--ff-workspace-sidebar-expanded-width)",
        }}
      >
        <SidebarContent
          pathname={pathname}
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          onOpenInvite={() => setInviteOpen(true)}
          showCollapseToggle
        />
      </aside>

      <Drawer
        open={mobileOpen}
        onOpenChange={onMobileOpenChange}
        side="left"
        modal
        width="var(--ff-workspace-sidebar-expanded-width)"
        title="Navigation"
      >
        <div className="-mx-5 -my-4 h-[calc(100%+2rem)] bg-ff-rail">
          <SidebarContent
            pathname={pathname}
            collapsed={false}
            showCollapseToggle={false}
            onOpenInvite={() => setInviteOpen(true)}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </div>
      </Drawer>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle>Invite your teammates</DialogTitle>
              <Badge variant="neutral">Placeholder</Badge>
            </div>
            <DialogDescription>
              Team collaboration and email invitations are outside this single-workspace SQLite assignment.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div className="flex items-center gap-2">
              <Input
                aria-label="Teammate emails (placeholder)"
                placeholder="Emails separated by comma or tab (placeholder)"
                disabled
              />
              <Button
                variant="primary"
                size="md"
                onClick={() =>
                  notify.info("Teammate invitations are a placeholder", {
                    description:
                      "No email invites are sent in demo mode; all meetings remain immediately accessible.",
                  })
                }
              >
                Send Invite
              </Button>
            </div>
            <p className="ff-meta">
              Use local workspace views directly without login tokens or collaborator invitations.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" size="sm" onClick={() => setInviteOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

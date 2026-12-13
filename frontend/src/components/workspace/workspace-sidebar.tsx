"use client";

import * as React from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { Drawer, IconButton, Tooltip } from "@/components/ui";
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
  if (item.id === "home") {
    return false;
  }
  return item.matchPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

interface SidebarContentProps {
  pathname: string;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  showCollapseToggle?: boolean;
}

function SidebarContent({
  pathname,
  collapsed,
  onToggleCollapse,
  onNavigate,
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

      {/* Bottom Pinned Group: Integrations & Settings */}
      <div
        className={cn(
          "mt-auto border-t border-ff-border-subtle py-2.5",
          collapsed ? "px-1.5" : "px-2.5"
        )}
      >
        <div className="space-y-1">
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
  return (
    <>
      <aside
        aria-label="Workspace sidebar"
        data-state={collapsed ? "collapsed" : "expanded"}
        className="ff-motion-sidebar hidden h-full shrink-0 border-r border-ff-border bg-ff-surface lg:block"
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
        <div className="-mx-5 -my-4 h-[calc(100%+2rem)]">
          <SidebarContent
            pathname={pathname}
            collapsed={false}
            showCollapseToggle={false}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </div>
      </Drawer>
    </>
  );
}

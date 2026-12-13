"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Home,
  Info,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Settings,
  Sun,
  User,
} from "lucide-react";
import {
  Avatar,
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
  Tooltip,
  notify,
} from "@/components/ui";
import { useTheme, type ThemePreference } from "@/components/providers/theme-provider";
import { cn } from "@/lib/cn";
import { API_BASE_URL } from "@/lib/constants";
import { exitDemoSession } from "@/lib/demo-session";
import { DEFAULT_WORKSPACE_USER } from "./navigation-config";

export interface ProfileMenuProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Moon }> = [
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
];

/** Reference-matched Fireflies workspace & profile menu (`27-profile-menu.webp`) using fictional demo info. */
export function ProfileMenu({ collapsed = false, onNavigate }: ProfileMenuProps) {
  const router = useRouter();
  const { preference, setPreference } = useTheme();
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
        initials={DEFAULT_WORKSPACE_USER.initials}
        shape="square"
        color={DEFAULT_WORKSPACE_USER.avatarColor}
        className="h-7 w-7 shrink-0 text-[11px]"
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

        <DropdownMenuContent align="start" side="bottom" className="w-[272px] p-1">
          <DropdownMenuLabel className="px-2.5 py-2">
            <div className="flex items-center gap-2.5">
              <Avatar
                name={DEFAULT_WORKSPACE_USER.name}
                initials={DEFAULT_WORKSPACE_USER.initials}
                shape="square"
                color={DEFAULT_WORKSPACE_USER.avatarColor}
                className="h-8 w-8 shrink-0 text-[11px]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate ff-nav-label font-semibold text-ff-heading">
                  Hi {DEFAULT_WORKSPACE_USER.shortName.toUpperCase()}
                </p>
                <p className="truncate text-[11px] font-normal text-ff-ink-muted">
                  {DEFAULT_WORKSPACE_USER.email}
                </p>
              </div>
            </div>
            <div className="mt-2.5 rounded-ff-sm border border-ff-border bg-ff-subcard px-2.5 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-ff-ink-secondary">
                  {DEFAULT_WORKSPACE_USER.planLabel}
                </span>
                <Badge variant="success">SQLite</Badge>
              </div>
              <p className="mt-0.5 text-[11px] font-normal text-ff-ink-muted">
                Default authenticated demo session
              </p>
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

          {/* Reference-matched Theme selector inside Profile Menu (`27-profile-menu.webp`) */}
          <div className="px-2.5 py-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ff-ink">
                <Palette className="h-3.5 w-3.5 text-ff-ink-muted" aria-hidden="true" />
                <span>Theme</span>
                <span className="rounded-ff-xs bg-ff-brand-tint px-1.5 py-0.5 text-[10px] leading-none font-semibold text-ff-brand-ink">
                  BETA
                </span>
              </span>
              <span className="text-[11px] capitalize text-ff-ink-muted">{preference}</span>
            </div>
            <div
              role="group"
              aria-label="Theme preference"
              className="grid grid-cols-3 gap-1 rounded-ff-sm border border-ff-border bg-ff-input p-0.5"
            >
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = preference === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreference(option.value)}
                    className={cn(
                      "ff-motion-control flex items-center justify-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-medium",
                      active
                        ? "bg-ff-segment-active text-ff-heading shadow-xs"
                        : "text-ff-ink-muted hover:text-ff-heading"
                    )}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <DropdownMenuSeparator />
          <DropdownMenuItem
            leadingIcon={<Home className="h-4 w-4" />}
            onSelect={() => {
              onNavigate?.();
              router.push("/");
            }}
          >
            Return to Homepage
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<LogOut className="h-4 w-4" />}
            onSelect={() => {
              exitDemoSession();
              onNavigate?.();
              notify.info("Exited demo view — your SQLite meetings remain saved");
              router.push("/login");
            }}
          >
            Exit Demo Session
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
            <div className="space-y-2 rounded-ff-sm border border-ff-border bg-ff-subcard p-3">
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

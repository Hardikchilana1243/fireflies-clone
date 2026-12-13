"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { MeetingsContextualSidebar } from "@/components/meetings/meetings-contextual-sidebar";
import { CaptureModalProvider } from "./capture-modal-context";
import { TopNavigation } from "./top-navigation";
import { WorkspaceSidebar } from "./workspace-sidebar";

export interface AppShellProps {
  children: React.ReactNode;
  contextualSidebar?: React.ReactNode;
  titleOverride?: string;
}

/** Root Fireflies workspace shell coordinating sidebar (`56px`/`250px`), optional contextual drawer, and sticky topbar. */
export function AppShell({
  children,
  contextualSidebar,
  titleOverride,
}: AppShellProps) {
  const pathname = usePathname();
  const isMeetingsLibrary = pathname === "/meetings" || pathname === "/";
  const [userCollapsedOverride, setUserCollapsedOverride] = React.useState<boolean | null>(
    null
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Match Fireflies reference: `/meetings` pairs a collapsed 56px icon rail with the 260px
  // contextual Meetings drawer (`notebook_08.png`), while sibling routes default to expanded 250px.
  const collapsed = userCollapsedOverride ?? isMeetingsLibrary;
  const resolvedContextualSidebar =
    contextualSidebar ?? (isMeetingsLibrary ? <MeetingsContextualSidebar /> : null);

  return (
    <CaptureModalProvider>
      <div className="flex h-dvh w-full overflow-hidden bg-ff-surface text-ff-ink">
        <WorkspaceSidebar
          pathname={pathname}
          collapsed={collapsed}
          onToggleCollapse={() => setUserCollapsedOverride(!collapsed)}
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
        />

        {resolvedContextualSidebar ? (
          <div className="hidden h-full shrink-0 md:flex">{resolvedContextualSidebar}</div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TopNavigation
            onOpenMobileMenu={() => setMobileOpen(true)}
            titleOverride={titleOverride}
          />
          <main
            className={cn(
              "flex-1 bg-ff-surface",
              isMeetingsLibrary
                ? "flex min-h-0 flex-col overflow-hidden"
                : "ff-scroll-region"
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </CaptureModalProvider>
  );
}

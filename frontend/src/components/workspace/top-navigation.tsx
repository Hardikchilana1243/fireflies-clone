"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Menu, UserPlus } from "lucide-react";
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
  IconButton,
  SearchInput,
} from "@/components/ui";
import { CaptureMenu } from "./capture-menu";
import { getWorkspacePageTitle } from "./navigation-config";

export interface TopNavigationProps {
  onOpenMobileMenu: () => void;
  titleOverride?: string;
}

function TopSearchForm() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("search") ?? "";
  return <TopSearchFormInner key={urlQuery} urlQuery={urlQuery} />;
}

function TopSearchFormInner({ urlQuery }: { urlQuery: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(urlQuery);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const applySearch = (nextQuery: string) => {
    const params = new URLSearchParams(pathname === "/meetings" ? searchParams.toString() : "");
    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set("search", trimmed);
    } else {
      params.delete("search");
    }
    const qs = params.toString();
    router.push(qs ? `/meetings?${qs}` : "/meetings");
  };

  return (
    <form
      role="search"
      aria-label="Global meeting title search"
      onSubmit={(event) => {
        event.preventDefault();
        applySearch(query);
      }}
      className="w-full max-w-[320px]"
    >
      <SearchInput
        ref={inputRef}
        aria-label="Search by title or keyword"
        value={query}
        onValueChange={setQuery}
        onClear={() => {
          if (pathname === "/meetings" && searchParams.get("search")) {
            applySearch("");
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            if (query) {
              setQuery("");
            } else {
              inputRef.current?.blur();
            }
          }
        }}
        shortcutHint="Ctrl + K"
        placeholder="Search by title or keyword"
        className="bg-ff-surface"
      />
    </form>
  );
}

/** Reference-matched `56px` Fireflies sticky top navigation bar. */
export function TopNavigation({ onOpenMobileMenu, titleOverride }: TopNavigationProps) {
  const pathname = usePathname();
  const pageTitle = titleOverride ?? getWorkspacePageTitle(pathname);
  const [inviteOpen, setInviteOpen] = React.useState(false);

  return (
    <>
      <header
        className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-ff-border bg-ff-surface px-4 lg:px-6"
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <IconButton
            aria-label="Open workspace navigation"
            variant="ghost"
            size="sm"
            onClick={onOpenMobileMenu}
            className="lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </IconButton>
          <h1 className="truncate text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] text-ff-heading">
            {pageTitle}
          </h1>
        </div>

        <div className="hidden flex-1 justify-center px-4 sm:flex">
          <React.Suspense
            fallback={
              <div className="h-[var(--ff-input-height)] w-full max-w-[320px] rounded-ff-sm border border-ff-border bg-ff-input" />
            }
          >
            <TopSearchForm />
          </React.Suspense>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<UserPlus className="h-3.5 w-3.5 text-ff-brand-hover" />}
            onClick={() => setInviteOpen(true)}
            className="h-[34px] border-ff-brand-tint-hover bg-ff-surface px-3 text-ff-brand-hover hover:bg-ff-brand-tint hover:text-ff-brand-hover"
          >
            <span className="hidden sm:inline">Invite</span>
          </Button>
          <CaptureMenu />
        </div>
      </header>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Invite Teammates (Placeholder)</DialogTitle>
            <DialogDescription>
              Team collaboration and multi-user invitations are permitted placeholders outside this
              single-workspace assignment scope.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="rounded-ff-sm border border-ff-border bg-ff-rail p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="ff-nav-label text-ff-heading">Collaboration Status</span>
                <Badge variant="neutral">Placeholder</Badge>
              </div>
              <p className="mt-1.5 ff-meta">
                All meetings, transcripts, summaries, and action items operate immediately under the
                default logged-in workspace without requiring email invites or auth tokens.
              </p>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

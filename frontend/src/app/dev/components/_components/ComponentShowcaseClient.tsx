"use client";

import * as React from "react";
import {
  ArrowUpDown,
  Bot,
  Calendar,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Filter,
  FolderOpen,
  Link2,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  FieldError,
  FieldLabel,
  FilterChip,
  IconButton,
  Input,
  MeetingRowSkeleton,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  SearchInput,
  SummarySkeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  TranscriptSegmentSkeleton,
  notify,
} from "@/components/ui";
import type { CheckedState } from "@/components/ui";

const DEMO_PARTICIPANTS = [
  { id: 1, name: "Alex Morgan", color: "#5C6BC0", role: "Product Lead" },
  { id: 2, name: "Sarah Chen", color: "#10B981", role: "Staff Engineer" },
  { id: 3, name: "James Patel", color: "#6938EF", role: "Design Architect" },
  { id: 4, name: "Priya Nair", color: "#EC4899", role: "QA Lead" },
  { id: 5, name: "Marcus Lee", color: "#F59E0B", role: "TPM" },
];

export function ComponentShowcaseClient() {
  const [globalSearch, setGlobalSearch] = React.useState("");
  const [localSearch, setLocalSearch] = React.useState("");
  const [localExpanded, setLocalExpanded] = React.useState(false);
  const [titleValue, setTitleValue] = React.useState("Q1 Architecture Sync");
  const [notesValue, setNotesValue] = React.useState("");

  const [taskChecked, setTaskChecked] = React.useState<boolean>(false);
  const [selectAllChecked, setSelectAllChecked] =
    React.useState<CheckedState>("indeterminate");

  const [chips, setChips] = React.useState([
    { id: "p-sarah", prefix: "Participant", label: "Sarah Chen" },
    { id: "date-7d", prefix: "Date", label: "Last 7 days" },
  ]);

  const [sortOrder, setSortOrder] = React.useState("newest");
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filterCategory, setFilterCategory] = React.useState<"participants" | "date">(
    "participants"
  );
  const [filterSearch, setFilterSearch] = React.useState("");
  const [selectedParticipantNames, setSelectedParticipantNames] = React.useState<string[]>([
    "Sarah Chen",
  ]);

  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deletePending, setDeletePending] = React.useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = React.useState(false);
  const [toolPanelOpen, setToolPanelOpen] = React.useState(false);
  const [loadingButtonDemo, setLoadingButtonDemo] = React.useState(false);
  const [retryingDemo, setRetryingDemo] = React.useState(false);

  const visibleParticipants = DEMO_PARTICIPANTS.filter((p) =>
    p.name.toLowerCase().includes(filterSearch.toLowerCase())
  );

  const toggleParticipantFilter = (name: string) => {
    setSelectedParticipantNames((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  return (
    <main className="min-h-screen bg-ff-rail text-ff-ink">
      <header
        className="sticky top-0 z-20 flex items-center justify-between border-b border-ff-border bg-ff-surface px-6"
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <div className="flex items-center gap-3">
          <Avatar name="Fireflies" initials="F" shape="square" size="sm" color="#6938EF" />
          <h1 className="ff-heading-page">Fireflies Shared Components Preview</h1>
          <Badge variant="brand">Internal Dev Only · Phase 10D</Badge>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput
            aria-label="Global component preview search"
            value={globalSearch}
            onValueChange={setGlobalSearch}
            shortcutHint="Ctrl + K"
            placeholder="Search by title or keyword"
            containerClassName="hidden w-[290px] sm:flex"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="primary"
                trailingIcon={<ChevronDown className="h-3.5 w-3.5" />}
              >
                Capture
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>Create or Import (Preview)</DropdownMenuLabel>
              <DropdownMenuItem
                leadingIcon={<Upload className="h-4 w-4" />}
                onSelect={() =>
                  notify.info("Preview demonstration: Upload Transcript (.txt/.vtt)")
                }
              >
                Upload Transcript (.txt / .vtt)
              </DropdownMenuItem>
              <DropdownMenuItem
                leadingIcon={<FileText className="h-4 w-4" />}
                onSelect={() =>
                  notify.info("Preview demonstration: Paste Transcript Form")
                }
              >
                Paste Transcript
              </DropdownMenuItem>
              <DropdownMenuItem
                leadingIcon={<Plus className="h-4 w-4" />}
                onSelect={() =>
                  notify.info("Preview demonstration: New Manual Meeting")
                }
              >
                New Manual Meeting
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled
                leadingIcon={<Bot className="h-4 w-4" />}
              >
                Invite Notetaker Bot (Placeholder)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* 1. Buttons & Icon Buttons */}
        <section className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="ff-heading-section">1. Buttons &amp; Icon Buttons</h2>
            <span className="ff-meta">
              Reference control heights: 36px (md) / 30px (sm) · 32px icon square
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              leadingIcon={<Share2 className="h-3.5 w-3.5" />}
              onClick={() => notify.info("Preview demonstration: Share action")}
            >
              Share
            </Button>
            <Button
              variant="secondary"
              trailingIcon={<ChevronRight className="h-3.5 w-3.5" />}
              onClick={() => setDetailsDrawerOpen(true)}
            >
              Details
            </Button>
            <Button variant="ghost" leadingIcon={<Pencil className="h-3.5 w-3.5" />}>
              Edit
            </Button>
            <Button
              variant="destructive"
              leadingIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setDeleteDialogOpen(true)}
            >
              Delete Meeting
            </Button>
            <Button
              variant="link"
              leadingIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              Customize Notes
            </Button>
            <Button variant="secondary" size="sm" disabled>
              Disabled
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={loadingButtonDemo}
              onClick={() => {
                setLoadingButtonDemo(true);
                setTimeout(() => setLoadingButtonDemo(false), 600);
              }}
            >
              {loadingButtonDemo ? "Saving..." : "Test Loading"}
            </Button>

            <div className="mx-1 h-6 w-px bg-ff-border" aria-hidden="true" />

            <Tooltip content="Play" shortcut="Space">
              <IconButton
                aria-label="Play meeting audio"
                variant="brand"
                size="lg"
                shape="circle"
                onClick={() => notify.info("Preview demonstration: Play toggle")}
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </IconButton>
            </Tooltip>

            <Tooltip content="Meeting actions">
              <IconButton aria-label="Open quick meeting menu" variant="outline">
                <MoreHorizontal className="h-4 w-4" />
              </IconButton>
            </Tooltip>

            <Tooltip content="Search meetings">
              <IconButton
                aria-label="Expand local search"
                variant="outline"
                active={localExpanded}
                onClick={() => setLocalExpanded((prev) => !prev)}
              >
                <Search className="h-4 w-4" />
              </IconButton>
            </Tooltip>
          </div>
        </section>

        {/* 2. Inputs, Textarea & Search Controls */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">2. Form Inputs &amp; Validation</h2>
            <div className="space-y-4">
              <div>
                <FieldLabel htmlFor="demo-meeting-title" required>
                  Meeting Title
                </FieldLabel>
                <Input
                  id="demo-meeting-title"
                  className="mt-1.5"
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  placeholder="Enter meeting title..."
                />
              </div>

              <div>
                <FieldLabel htmlFor="demo-invalid-email">Participant Email (Error Demo)</FieldLabel>
                <Input
                  id="demo-invalid-email"
                  className="mt-1.5"
                  defaultValue="invalid-email"
                  error
                  aria-describedby="demo-invalid-email-error"
                />
                <FieldError
                  id="demo-invalid-email-error"
                  message="Enter a valid participant email address or leave optional."
                />
              </div>

              <div>
                <FieldLabel htmlFor="demo-transcript-paste">Paste Transcript Snippet</FieldLabel>
                <Textarea
                  id="demo-transcript-paste"
                  className="mt-1.5"
                  rows={3}
                  value={notesValue}
                  onChange={(e) => setNotesValue(e.target.value)}
                  placeholder="[00:00] Alex Morgan: Good morning everyone..."
                />
              </div>
            </div>
          </div>

          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">3. Search Expansion, Avatars, Badges &amp; Checkboxes</h2>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <SearchInput
                  aria-label="Filter local list"
                  value={localSearch}
                  onValueChange={setLocalSearch}
                  expanded={localExpanded}
                  onFocus={() => setLocalExpanded(true)}
                  placeholder="Search meetings..."
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setLocalExpanded((prev) => !prev)}
                >
                  {localExpanded ? "Compact Width" : "Expand Search"}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-ff-border-subtle pt-4">
                <Avatar name="Meeting Alpha" initials="M" shape="square" size="md" color="#5C6BC0" />
                <AvatarGroup participants={DEMO_PARTICIPANTS} max={3} size="sm" />
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="topic">Product Roadmap</Badge>
                  <Badge variant="topic">SQLite</Badge>
                  <Badge variant="brand">Heuristic</Badge>
                  <Badge variant="success">Completed</Badge>
                  <Badge variant="warning">Processing</Badge>
                  <Badge variant="danger">Overdue</Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-ff-border-subtle pt-4">
                {chips.map((chip) => (
                  <FilterChip
                    key={chip.id}
                    prefix={chip.prefix}
                    label={chip.label}
                    onRemove={() =>
                      setChips((prev) => prev.filter((item) => item.id !== chip.id))
                    }
                  />
                ))}
                {chips.length < 2 ? (
                  <Button
                    variant="link"
                    onClick={() =>
                      setChips([
                        { id: "p-sarah", prefix: "Participant", label: "Sarah Chen" },
                        { id: "date-7d", prefix: "Date", label: "Last 7 days" },
                      ])
                    }
                  >
                    Reset chips
                  </Button>
                ) : null}
              </div>

              <div className="space-y-2.5 border-t border-ff-border-subtle pt-4">
                <Checkbox
                  checked={selectAllChecked}
                  onCheckedChange={(next) => setSelectAllChecked(next)}
                  label="Select visible meetings (Indeterminate demo)"
                />
                <Checkbox
                  checked={taskChecked}
                  onCheckedChange={(next) => setTaskChecked(next === true)}
                  strikeWhenChecked
                  label="Finalize Phase 10D accessibility keyboard checks"
                />
                <Checkbox checked={false} disabled label="Bot sync placeholder (Disabled)" />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Dropdown Menus, Filter Popover, Dialogs & Drawers */}
        <section className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="ff-heading-section">4. Dropdown Menus, Two-Pane Filter Popover, Dialogs &amp; Drawers</h2>
            <span className="ff-meta">
              Styled to FF-MENU-01 and FF-FILTER-01 Fireflies references
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Reference Ellipsis Meeting Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton aria-label="Meeting row actions menu" variant="outline">
                  <MoreHorizontal className="h-4 w-4" />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuItem
                  leadingIcon={<Share2 className="h-4 w-4" />}
                  onSelect={() => notify.info("Preview demonstration: Share meeting")}
                >
                  Share
                </DropdownMenuItem>
                <DropdownMenuItem
                  leadingIcon={<Link2 className="h-4 w-4" />}
                  shortcut="Ctrl+L"
                  onSelect={() => notify.success("Preview demonstration: Link copied")}
                >
                  Copy Link
                </DropdownMenuItem>
                <DropdownMenuItem
                  leadingIcon={<Pencil className="h-4 w-4" />}
                  onSelect={() => notify.info("Preview demonstration: Rename meeting")}
                >
                  Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  destructive
                  leadingIcon={<Trash2 className="h-4 w-4" />}
                  onSelect={() => setDeleteDialogOpen(true)}
                >
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Sort Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  leadingIcon={<ArrowUpDown className="h-3.5 w-3.5" />}
                >
                  Sort: {sortOrder === "newest" ? "Newest first" : "Oldest first"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                <DropdownMenuLabel>Recency Order</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={sortOrder} onValueChange={setSortOrder}>
                  <DropdownMenuRadioItem value="newest">Newest first</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="oldest">Oldest first</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Reference Two-Pane Filter Popover */}
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="secondary"
                  leadingIcon={<Filter className="h-3.5 w-3.5" />}
                  className={
                    filterOpen || selectedParticipantNames.length > 0
                      ? "border-ff-brand text-ff-brand-hover"
                      : undefined
                  }
                >
                  Filters
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[460px] max-w-[calc(100vw-32px)] p-0">
                <div className="grid min-h-[250px] grid-cols-[160px_1fr]">
                  <div className="flex flex-col justify-between border-r border-ff-border bg-ff-rail p-2">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setFilterCategory("participants")}
                        className={`ff-motion-control flex w-full items-center gap-2 rounded-ff-sm px-2.5 py-2 text-left ff-nav-label ${
                          filterCategory === "participants"
                            ? "bg-ff-brand-tint text-ff-brand-hover"
                            : "text-ff-ink hover:bg-ff-hover"
                        }`}
                      >
                        <span>Participants</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterCategory("date")}
                        className={`ff-motion-control flex w-full items-center gap-2 rounded-ff-sm px-2.5 py-2 text-left ff-nav-label ${
                          filterCategory === "date"
                            ? "bg-ff-brand-tint text-ff-brand-hover"
                            : "text-ff-ink hover:bg-ff-hover"
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Date Range</span>
                      </button>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedParticipantNames([]);
                        setFilterSearch("");
                      }}
                    >
                      Clear All Filters
                    </Button>
                  </div>

                  <div className="p-3">
                    {filterCategory === "participants" ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <SearchInput
                            aria-label="Search participant filters"
                            value={filterSearch}
                            onValueChange={setFilterSearch}
                            placeholder="Search participant"
                            containerClassName="flex-1"
                          />
                          <PopoverClose asChild>
                            <Button variant="ghost" size="sm">
                              Done
                            </Button>
                          </PopoverClose>
                        </div>
                        <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                          {visibleParticipants.map((participant) => (
                            <div
                              key={participant.id}
                              className="flex items-center justify-between rounded-ff-sm px-1.5 py-1 hover:bg-ff-hover"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <Avatar
                                  name={participant.name}
                                  color={participant.color}
                                  size="sm"
                                />
                                <span className="truncate ff-nav-label text-ff-heading">
                                  {participant.name}
                                </span>
                              </div>
                              <Checkbox
                                aria-label={`Filter by ${participant.name}`}
                                checked={selectedParticipantNames.includes(participant.name)}
                                onCheckedChange={() =>
                                  toggleParticipantFilter(participant.name)
                                }
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 ff-body text-ff-ink-secondary">
                        <p className="ff-form-label">Date Presets</p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="brand">Last 7 days</Badge>
                          <Badge variant="neutral">Last 30 days</Badge>
                          <Badge variant="neutral">Custom range</Badge>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Standard Edit Metadata Dialog */}
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary">Open Edit Dialog</Button>
              </DialogTrigger>
              <DialogContent size="sm">
                <DialogHeader>
                  <DialogTitle>Edit Meeting Metadata (Preview)</DialogTitle>
                  <DialogDescription>
                    Sample modal using centralized backdrop, radius, and focus-trap tokens.
                  </DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-3">
                  <div>
                    <FieldLabel htmlFor="dialog-title-input">Title</FieldLabel>
                    <Input
                      id="dialog-title-input"
                      className="mt-1"
                      defaultValue="Q1 Architecture Sync"
                    />
                  </div>
                </DialogBody>
                <DialogFooter>
                  <Button
                    variant="secondary"
                    onClick={() => notify.info("Preview demonstration: Closed without saving")}
                  >
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button
              variant="secondary"
              trailingIcon={<ChevronRight className="h-3.5 w-3.5" />}
              onClick={() => setDetailsDrawerOpen(true)}
            >
              Details Drawer (Modal)
            </Button>

            <Button
              variant="secondary"
              onClick={() => setToolPanelOpen((prev) => !prev)}
            >
              {toolPanelOpen ? "Close Non-Modal Panel" : "Open Non-Modal Panel"}
            </Button>
          </div>
        </section>

        {/* 5. Tabs & Toasts */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">5. Tabs (Underline &amp; Segmented)</h2>
            <div className="space-y-5">
              <Tabs defaultValue="transcript">
                <TabsList variant="underline">
                  <TabsTrigger value="transcript" variant="underline">
                    Transcript
                  </TabsTrigger>
                  <TabsTrigger value="details" variant="underline">
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="askfred" variant="underline" disabled>
                    AskFred (Placeholder)
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="transcript">
                  <p className="ff-body text-ff-ink-secondary">
                    Active underline tab (#6938EF) matching Notepad right transcript panel.
                  </p>
                </TabsContent>
                <TabsContent value="details">
                  <p className="ff-body text-ff-ink-secondary">
                    Meeting details, date, duration, and participant metadata view.
                  </p>
                </TabsContent>
              </Tabs>

              <Tabs defaultValue="notes">
                <TabsList variant="segmented">
                  <TabsTrigger value="notes" variant="segmented">
                    Notes
                  </TabsTrigger>
                  <TabsTrigger value="chapters" variant="segmented">
                    Chapters
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="notes">
                  <p className="ff-body text-ff-ink-secondary">
                    Segmented switch matching Fireflies Notepad top Notes/Chapters control.
                  </p>
                </TabsContent>
                <TabsContent value="chapters">
                  <p className="ff-body text-ff-ink-secondary">
                    Chronological timestamped chapters (00:00, 02:14, 05:40).
                  </p>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">6. Toast Notifications (Preview Demonstrations)</h2>
            <p className="mb-3 ff-meta">
              Non-focus-stealing Sonner stack styled in Fireflies palette (prepared for Phase 11+ API actions).
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  notify.success("Preview demonstration: Meeting saved", {
                    description: "Title and participant roster persisted.",
                  })
                }
              >
                Success Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  notify.error("Preview demonstration: Upload failed", {
                    description: "File exceeds 2 MB transcript import limit.",
                  })
                }
              >
                Error Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  notify.info("Preview demonstration: Link copied to clipboard")
                }
              >
                Info Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  notify.warning("Preview demonstration: Simulated audio playback active")
                }
              >
                Warning Toast
              </Button>
            </div>
          </div>
        </section>

        {/* 7. Loading, Empty & Error States */}
        <section className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
          <h2 className="ff-heading-section mb-4">7. Loading Skeletons, Empty &amp; Error States</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="ff-form-label">Loading Placeholders</p>
              <MeetingRowSkeleton />
              <div className="rounded-ff-md border border-ff-border p-4">
                <TranscriptSegmentSkeleton />
                <div className="my-2 border-t border-ff-border-subtle" />
                <SummarySkeleton />
              </div>
            </div>

            <div className="space-y-4">
              <EmptyState
                icon={<FolderOpen className="h-5 w-5" />}
                title="No meetings match these filters"
                description="Try clearing participant filters or adjusting your date range."
                action={
                  <Button variant="secondary" size="sm">
                    Clear all filters
                  </Button>
                }
              />
              <ErrorState
                title="Unable to fetch meetings"
                message="The API server did not respond in time. Verify the backend is running."
                retrying={retryingDemo}
                onRetry={() => {
                  setRetryingDemo(true);
                  setTimeout(() => setRetryingDemo(false), 500);
                }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Illustrative Delete Meeting Confirmation Modal */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        variant="destructive"
        title="Delete Q1 Architecture Sync?"
        description="This preview shows the cascade confirmation pattern: transcript segments, summary notes, chapters, topics, and action items will be permanently removed."
        confirmLabel="Delete Meeting"
        loading={deletePending}
        onConfirm={() => {
          setDeletePending(true);
          setTimeout(() => {
            setDeletePending(false);
            setDeleteDialogOpen(false);
            notify.info("Preview demonstration: No meeting was deleted");
          }, 350);
        }}
      />

      {/* Modal Right Details Drawer */}
      <Drawer
        open={detailsDrawerOpen}
        onOpenChange={setDetailsDrawerOpen}
        title="Q1 Architecture Sync"
        description="Dec 11 · 4:30 PM · 18 min · Seeded meeting"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Copy className="h-3.5 w-3.5" />}
              onClick={() => notify.info("Preview demonstration: Summary copied")}
            >
              Copy Summary
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setDetailsDrawerOpen(false)}
            >
              Done
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <div>
            <h3 className="ff-form-label">Overview</h3>
            <p className="mt-1.5 ff-body text-ff-ink-secondary">
              Reviewed API contracts, agreed to preserve synchronous SQLAlchemy sessions with
              foreign keys enforced, and scheduled transcript playback milestone.
            </p>
          </div>
          <div>
            <h3 className="ff-form-label">Participants ({DEMO_PARTICIPANTS.length})</h3>
            <ul className="mt-2 space-y-2">
              {DEMO_PARTICIPANTS.map((participant) => (
                <li
                  key={participant.id}
                  className="flex items-center justify-between rounded-ff-sm border border-ff-border-subtle px-2.5 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={participant.name} color={participant.color} size="sm" />
                    <div>
                      <p className="ff-nav-label text-ff-heading">{participant.name}</p>
                      <p className="ff-meta">{participant.role}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Drawer>

      {/* Non-Modal Left Panel Drawer */}
      <Drawer
        open={toolPanelOpen}
        onOpenChange={setToolPanelOpen}
        modal={false}
        side="left"
        width="var(--ff-smart-search-width)"
        title="Smart Outline"
        description="Non-modal side panel (parallel editing)"
      >
        <p className="ff-body text-ff-ink-secondary">
          This non-modal drawer lets users continue interacting with the main workspace without
          a backdrop overlay or focus trap.
        </p>
      </Drawer>
    </main>
  );
}

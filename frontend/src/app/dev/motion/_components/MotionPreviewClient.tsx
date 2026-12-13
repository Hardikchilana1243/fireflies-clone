"use client";

import { useEffect, useState } from "react";

export function MotionPreviewClient() {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [taskCompleted, setTaskCompleted] = useState(false);
  const [activeSegment, setActiveSegment] = useState<1 | 2>(1);
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setModalOpen(false);
        setDrawerOpen(false);
        setTooltipOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <main className="min-h-screen bg-ff-rail text-ff-ink">
      <header
        className="sticky top-0 z-10 flex items-center justify-between border-b border-ff-border bg-ff-surface px-6"
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center justify-center rounded-ff-sm bg-ff-brand text-white ff-btn-text"
            style={{ width: "28px", height: "28px" }}
          >
            M
          </span>
          <h1 className="ff-heading-page">Fireflies Motion System Preview</h1>
          <span className="rounded-full bg-ff-brand-tint px-2.5 py-0.5 ff-meta font-medium text-ff-brand-hover">
            Internal Dev Only · Phase 10C
          </span>
        </div>
        <span className="ff-meta">data-state + prefers-reduced-motion verified</span>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* 1. Sidebar Expand / Collapse + Search Expansion */}
        <section className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="ff-heading-section">1. Sidebar Collapse &amp; Search Expansion</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-expanded={sidebarExpanded}
                onClick={() => setSidebarExpanded((prev) => !prev)}
                className="ff-motion-control rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 ff-btn-text text-ff-ink hover:bg-ff-hover"
                style={{ height: "var(--ff-btn-height-sm)" }}
              >
                {sidebarExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
              </button>

              <div className="relative flex items-center">
                <button
                  type="button"
                  aria-expanded={searchExpanded}
                  onClick={() => setSearchExpanded((prev) => !prev)}
                  className="ff-motion-control mr-2 rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 ff-btn-text text-ff-ink hover:bg-ff-hover"
                  style={{ height: "var(--ff-btn-height-sm)" }}
                >
                  {searchExpanded ? "Shrink Search" : "Expand Search"}
                </button>
                <div className="relative flex items-center">
                  <input
                    type="search"
                    aria-label="Local meeting search"
                    placeholder="Search meetings..."
                    value={searchQuery}
                    onFocus={() => setSearchExpanded(true)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-state={searchExpanded ? "open" : "closed"}
                    className="ff-motion-search rounded-ff-sm border border-ff-border bg-ff-input pl-3 pr-7 ff-nav-label text-ff-heading focus:border-ff-border-active focus:bg-ff-surface focus:outline-none"
                    style={{
                      width: searchExpanded ? "260px" : "170px",
                      height: "var(--ff-input-height)",
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Clear search"
                    data-state={searchQuery.length > 0 ? "open" : "closed"}
                    onClick={() => setSearchQuery("")}
                    className="ff-motion-search-clear absolute right-2 ff-meta text-ff-ink-muted hover:text-ff-heading"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex overflow-hidden rounded-ff-sm border border-ff-border bg-ff-surface">
            <aside
              aria-label="Sample workspace sidebar"
              data-state={sidebarExpanded ? "expanded" : "collapsed"}
              className="ff-motion-sidebar shrink-0 border-r border-ff-border bg-ff-rail p-2"
              style={{
                width: sidebarExpanded
                  ? "var(--ff-workspace-sidebar-expanded-width)"
                  : "var(--ff-workspace-rail-width)",
              }}
            >
              <div className="space-y-1">
                {["Meetings", "Tasks", "Settings"].map((label, idx) => (
                  <div
                    key={label}
                    className={`flex items-center gap-2.5 rounded-ff-sm px-2.5 py-2 ff-nav-label ${
                      idx === 0
                        ? "bg-ff-brand-tint text-ff-brand-hover"
                        : "text-ff-ink"
                    }`}
                  >
                    <span className="inline-block h-4 w-4 shrink-0 rounded-ff-xs bg-current opacity-75" />
                    <span className="ff-motion-sidebar-label">{label}</span>
                  </div>
                ))}
              </div>
            </aside>
            <div className="flex-1 p-4">
              <p className="ff-row-title">Main Workspace Reflow Area</p>
              <p className="mt-1 ff-meta">
                Sidebar width state: <strong>{sidebarExpanded ? "expanded (250px)" : "collapsed (56px)"}</strong> · Search state:{" "}
                <strong>{searchExpanded ? "expanded (260px)" : "compact (170px)"}</strong>
              </p>
            </div>
          </div>
        </section>

        {/* 2. Button Hover, Dropdown Menu, Tooltip, Modal, Drawer, Toast */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">2. Buttons, Dropdowns, Tooltips &amp; Overlays</h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="ff-motion-control rounded-ff-sm bg-ff-brand px-3.5 text-white ff-btn-text hover:bg-ff-brand-hover"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                Open Modal
              </button>

              <button
                type="button"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((prev) => !prev)}
                className="ff-motion-control rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 ff-btn-text text-ff-ink hover:bg-ff-hover"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                {drawerOpen ? "Close Details Drawer" : "Details >"}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="ff-motion-control inline-flex items-center justify-center rounded-ff-sm border border-ff-border-strong bg-ff-surface ff-btn-text text-ff-ink hover:bg-ff-hover"
                  style={{ width: "var(--ff-icon-btn-size)", height: "var(--ff-btn-height-md)" }}
                  aria-label="Meeting actions menu"
                >
                  ⋯
                </button>
                <div
                  role="menu"
                  aria-label="Meeting quick actions"
                  aria-hidden={!menuOpen}
                  data-state={menuOpen ? "open" : "closed"}
                  className="ff-motion-menu absolute right-0 top-10 z-20 w-44 rounded-ff-md border border-ff-border bg-ff-surface py-1"
                  style={{ boxShadow: "var(--ff-shadow-dropdown)" }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="ff-motion-control block w-full px-3 py-2 text-left ff-nav-label text-ff-ink hover:bg-ff-hover"
                  >
                    Rename
                  </button>
                  <div className="my-1 border-t border-ff-border-subtle" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="ff-motion-control block w-full px-3 py-2 text-left ff-nav-label text-ff-danger hover:bg-ff-danger-tint"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div
                className="relative"
                onMouseEnter={() => setTooltipOpen(true)}
                onMouseLeave={() => setTooltipOpen(false)}
              >
                <button
                  type="button"
                  onFocus={() => setTooltipOpen(true)}
                  onBlur={() => setTooltipOpen(false)}
                  aria-label="Play simulated meeting"
                  className="ff-motion-control inline-flex items-center justify-center rounded-full bg-ff-brand-alt text-white ff-btn-text hover:bg-ff-brand-hover"
                  style={{ width: "38px", height: "38px" }}
                >
                  ▶
                </button>
                <div
                  role="tooltip"
                  data-state={tooltipOpen ? "open" : "closed"}
                  className="ff-motion-tooltip absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-ff-sm border border-ff-border bg-ff-surface px-2.5 py-1 ff-tooltip-text"
                  style={{ boxShadow: "var(--ff-shadow-subtle)" }}
                >
                  Play Space
                </div>
              </div>

              <button
                type="button"
                onClick={() => setToastOpen((prev) => !prev)}
                className="ff-motion-control rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 ff-btn-text text-ff-ink hover:bg-ff-hover"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                {toastOpen ? "Dismiss Toast" : "Trigger Toast"}
              </button>
            </div>
          </div>

          {/* 3. Checkbox Completion & Active Transcript Transition */}
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="ff-heading-section">3. Task Checkbox &amp; Transcript Active Turn</h2>
              <button
                type="button"
                onClick={() => setActiveSegment((prev) => (prev === 1 ? 2 : 1))}
                className="ff-motion-control rounded-ff-sm border border-ff-border-strong bg-ff-surface px-2.5 ff-meta font-medium text-ff-ink hover:bg-ff-hover"
                style={{ height: "var(--ff-btn-height-sm)" }}
              >
                Switch Active Turn
              </button>
            </div>

            <label className="mb-3 flex cursor-pointer items-center gap-2.5 rounded-ff-sm border border-ff-border-subtle p-2.5">
              <input
                type="checkbox"
                checked={taskCompleted}
                onChange={(e) => setTaskCompleted(e.target.checked)}
                className="ff-motion-checkbox h-4 w-4 accent-[#6938ef]"
              />
              <span
                className={`ff-motion-control ff-body ${
                  taskCompleted ? "line-through text-ff-ink-muted" : "text-ff-ink"
                }`}
              >
                Finalize Phase 10C reduced-motion checks
              </span>
            </label>

            <div className="space-y-2">
              {[
                {
                  id: 1 as const,
                  speaker: "Alex Morgan",
                  ts: "00:12",
                  text: "We confirmed the transition durations remain restrained between 120ms and 250ms.",
                },
                {
                  id: 2 as const,
                  speaker: "Sarah Chen",
                  ts: "00:24",
                  text: "Active transcript highlighting updates cleanly without delaying media seeking.",
                },
              ].map((seg) => {
                const isActive = activeSegment === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setActiveSegment(seg.id)}
                    data-active={isActive ? "true" : "false"}
                    className={`ff-motion-transcript-row block w-full rounded-ff-sm border p-2.5 text-left ${
                      isActive
                        ? "border-ff-border bg-ff-active-bg"
                        : "border-ff-border-subtle bg-ff-surface hover:bg-ff-hover"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="ff-transcript-speaker">{seg.speaker}</span>
                      <span className="ff-timestamp">{seg.ts}</span>
                    </div>
                    <p
                      className={`mt-1 ff-transcript-text ${
                        isActive ? "text-ff-active-line" : "text-ff-ink"
                      }`}
                    >
                      {seg.text}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Modal Overlay */}
      <div
        aria-hidden={!modalOpen}
        data-state={modalOpen ? "open" : "closed"}
        className="ff-motion-backdrop fixed inset-0 z-40 flex items-center justify-center p-4"
        style={{ backgroundColor: "var(--ff-backdrop)" }}
        onClick={() => setModalOpen(false)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="motion-modal-title"
          data-state={modalOpen ? "open" : "closed"}
          className="ff-motion-dialog w-full max-w-md rounded-ff-lg border border-ff-border bg-ff-surface p-5"
          style={{ boxShadow: "var(--ff-shadow-dialog)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3 id="motion-modal-title" className="ff-heading-section">
            Confirm Intelligence Regeneration
          </h3>
          <p className="mt-2 ff-body text-ff-ink-secondary">
            Sample Fireflies dialog demonstrating restrained backdrop fade and subtle 6px vertical settle.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="ff-motion-control rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 ff-btn-text text-ff-ink hover:bg-ff-hover"
              style={{ height: "var(--ff-btn-height-md)" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="ff-motion-control rounded-ff-sm bg-ff-brand px-3.5 ff-btn-text text-white hover:bg-ff-brand-hover"
              style={{ height: "var(--ff-btn-height-md)" }}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>

      {/* Right Details Drawer */}
      <aside
        aria-label="Meeting details drawer"
        aria-hidden={!drawerOpen}
        data-state={drawerOpen ? "open" : "closed"}
        className="ff-motion-drawer fixed bottom-0 right-0 top-14 z-30 border-l border-ff-border bg-ff-surface p-5"
        style={{
          width: "var(--ff-details-drawer-width)",
          boxShadow: "var(--ff-shadow-drawer)",
        }}
      >
        <div className="flex items-center justify-between border-b border-ff-border pb-3">
          <h3 className="ff-heading-section">Meeting Details</h3>
          <button
            type="button"
            aria-label="Close details drawer"
            onClick={() => setDrawerOpen(false)}
            className="ff-motion-control rounded-ff-sm px-2 py-1 ff-nav-label text-ff-ink-muted hover:bg-ff-hover hover:text-ff-heading"
          >
            ×
          </button>
        </div>
        <p className="mt-4 ff-body text-ff-ink-secondary">
          Horizontal drawer preview (360px width) aligned with FF-MENU-01 Details drawer behavior.
        </p>
      </aside>

      {/* Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        aria-hidden={!toastOpen}
        data-state={toastOpen ? "open" : "closed"}
        className="ff-motion-toast fixed bottom-16 right-5 z-50 flex items-center gap-3 rounded-ff-md border border-ff-border bg-ff-surface px-4 py-3"
        style={{ boxShadow: "var(--ff-shadow-dropdown)" }}
      >
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-ff-success" />
        <span className="ff-nav-label text-ff-heading">Meeting notes updated</span>
        <button
          type="button"
          aria-label="Close notification"
          onClick={() => setToastOpen(false)}
          className="ff-motion-control ml-2 ff-meta text-ff-ink-muted hover:text-ff-heading"
        >
          ×
        </button>
      </div>
    </main>
  );
}

import { notFound } from "next/navigation";

const COLOR_SWATCHES = [
  { name: "--ff-brand", hex: "#6938EF", origin: "Sampled", note: "Primary CTA fill" },
  { name: "--ff-brand-alt", hex: "#623AE6", origin: "Sampled", note: "Share / Play fill" },
  { name: "--ff-brand-hover", hex: "#5925DC", origin: "Sampled", note: "Active ink & hover" },
  { name: "--ff-brand-tint", hex: "#F4F3FF", origin: "Sampled", note: "Active channel bg" },
  { name: "--ff-surface", hex: "#FFFFFF", origin: "Sampled", note: "Cards, topbar, panels" },
  { name: "--ff-rail", hex: "#FCFCFD", origin: "Sampled", note: "Sidebar & rail surface" },
  { name: "--ff-input", hex: "#F9FAFB", origin: "Sampled", note: "Search input & row hover" },
  { name: "--ff-neutral-active", hex: "#F2F4F7", origin: "Sampled", note: "Neutral active pill" },
  { name: "--ff-border", hex: "#EAECF0", origin: "Sampled", note: "Primary hairline border" },
  { name: "--ff-heading", hex: "#101828", origin: "Sampled", note: "Titles & headings" },
  { name: "--ff-ink", hex: "#334054", origin: "Sampled", note: "Body & transcript text" },
  { name: "--ff-ink-muted", hex: "#667085", origin: "Sampled", note: "Metadata & timestamps" },
  { name: "--ff-link", hex: "#175CD3", origin: "Sampled", note: "Clickable timestamp link" },
  { name: "--ff-avatar-indigo", hex: "#5C6BC0", origin: "Sampled", note: "Meeting square avatar" },
  { name: "--ff-active-line", hex: "#C11574", origin: "Sampled", note: "Active spoken ink" },
  { name: "--ff-active-bg", hex: "#FFFAEA", origin: "Sampled", note: "Active segment fill" },
  { name: "--ff-search-match-bg", hex: "#FEF08A", origin: "Proposed", note: "Keyword search hit" },
  { name: "--ff-danger", hex: "#B73026", origin: "Sampled", note: "Destructive Delete" },
] as const;

const SPACING_TOKENS = [
  { token: "--ff-space-0-5", value: "2px" },
  { token: "--ff-space-1", value: "4px" },
  { token: "--ff-space-1-5", value: "6px" },
  { token: "--ff-space-2", value: "8px" },
  { token: "--ff-space-3", value: "12px" },
  { token: "--ff-space-4", value: "16px" },
  { token: "--ff-space-5", value: "20px" },
  { token: "--ff-space-6", value: "24px" },
  { token: "--ff-space-8", value: "32px" },
  { token: "--ff-space-10", value: "40px" },
] as const;

export default function DesignSystemPreviewPage() {
  // Exclude internal preview from production builds/runtime.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="min-h-screen bg-ff-rail text-ff-ink">
      <header
        className="sticky top-0 z-10 flex items-center justify-between border-b border-ff-border bg-ff-surface px-6"
        style={{ height: "var(--ff-topbar-height)" }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center justify-center rounded-ff-sm bg-ff-avatar-indigo text-white ff-btn-text"
            style={{ width: "28px", height: "28px" }}
          >
            F
          </span>
          <h1 className="ff-heading-page">Fireflies Design System Preview</h1>
          <span className="rounded-full bg-ff-brand-tint px-2.5 py-0.5 ff-meta text-ff-brand-hover font-medium">
            Internal Dev Only · Phase 10B
          </span>
        </div>
        <span className="ff-meta">Target Font: Inter (System Sans Fallback)</span>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-6 py-6">
        {/* Color Swatches */}
        <section className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
          <h2 className="ff-heading-section mb-4">1. Reference Color Tokens</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {COLOR_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="rounded-ff-sm border border-ff-border bg-ff-surface p-2"
              >
                <div
                  className="h-10 w-full rounded-ff-xs border border-ff-border-subtle"
                  style={{ backgroundColor: swatch.hex }}
                />
                <p className="mt-2 truncate font-mono text-[11px] font-semibold text-ff-heading">
                  {swatch.name}
                </p>
                <p className="ff-meta ff-tabular-time">
                  {swatch.hex} · {swatch.origin}
                </p>
                <p className="mt-0.5 text-[11px] text-ff-ink-secondary">{swatch.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Typography & Compact Metadata */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">2. Compact Typography Hierarchy</h2>
            <div className="space-y-3">
              <div>
                <span className="ff-meta">Page Heading (20px / 600)</span>
                <p className="ff-heading-page">Meetings</p>
              </div>
              <div>
                <span className="ff-meta">Meeting Notepad Title (22px / 600)</span>
                <p className="ff-heading-meeting">Product Roadmap — Q1 Planning</p>
              </div>
              <div>
                <span className="ff-meta">Section Heading (15px / 600)</span>
                <p className="ff-heading-section">Action items &amp; Key Discussion Points</p>
              </div>
              <div>
                <span className="ff-meta">Library Row Title (14px / 600)</span>
                <p className="ff-row-title">Engineering Weekly Standup</p>
              </div>
              <div>
                <span className="ff-meta">Body &amp; Transcript Dialogue (14px / 400 / 1.55)</span>
                <p className="ff-body">
                  We agreed to keep SQLite as the single relational database engine paired with persistent volume storage.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="ff-meta ff-tabular-time">Dec 11 · 4:30 PM · 04:49 · 4 participants</span>
                <span className="ff-timestamp">00:18</span>
                <span className="ff-meta ff-tabular-time">01:12 / 04:49</span>
              </div>
            </div>
          </div>

          {/* Spacing Scale & Radii / Shadows */}
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">3. Compact Spacing, Radii &amp; Surfaces</h2>
            <div className="space-y-2">
              {SPACING_TOKENS.map((item) => (
                <div key={item.token} className="flex items-center gap-3">
                  <span className="w-28 font-mono text-[11px] text-ff-ink-muted">{item.token}</span>
                  <span className="w-10 ff-meta ff-tabular-time">{item.value}</span>
                  <div
                    className="h-3 rounded-ff-xs bg-ff-brand"
                    style={{ width: item.value }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div
                className="rounded-ff-sm border border-ff-border bg-ff-surface p-3"
                style={{ boxShadow: "var(--ff-shadow-subtle)" }}
              >
                <p className="ff-nav-label text-ff-heading">Card / Subtle</p>
                <p className="ff-meta">6–8px radius</p>
              </div>
              <div
                className="rounded-ff-md border border-ff-border bg-ff-surface p-3"
                style={{ boxShadow: "var(--ff-shadow-dropdown)" }}
              >
                <p className="ff-nav-label text-ff-heading">Dropdown</p>
                <p className="ff-meta">Menu overlay</p>
              </div>
              <div
                className="rounded-ff-lg border border-ff-border bg-ff-surface p-3"
                style={{ boxShadow: "var(--ff-shadow-dialog)" }}
              >
                <p className="ff-nav-label text-ff-heading">Dialog</p>
                <p className="ff-meta">12px radius</p>
              </div>
            </div>
          </div>
        </section>

        {/* Controls & Active Navigation */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">4. Buttons, Inputs &amp; Active Navigation</h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-ff-sm bg-ff-brand px-3.5 text-white ff-btn-text hover:bg-ff-brand-hover"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                Capture / Import
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-ff-sm border border-ff-border-strong bg-ff-surface px-3 text-ff-ink ff-btn-text hover:bg-ff-hover"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                Details &gt;
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-ff-sm border border-ff-border bg-ff-danger-tint px-3 text-ff-danger ff-btn-text"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                Delete
              </button>
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center rounded-ff-sm border border-ff-border bg-ff-surface px-3 text-ff-ink ff-btn-text"
                style={{ height: "var(--ff-btn-height-md)" }}
              >
                Disabled
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="text"
                readOnly
                value="Search by title or keyword"
                aria-label="Preview search input"
                className="w-64 rounded-ff-sm border border-ff-border bg-ff-input px-3 ff-nav-label text-ff-ink-muted"
                style={{ height: "var(--ff-input-height)" }}
              />
              <nav className="flex gap-2" aria-label="Sample nav pills">
                <span className="rounded-ff-sm bg-ff-brand-tint px-3 py-1.5 ff-nav-label text-ff-brand-hover">
                  # My Meetings (Active)
                </span>
                <span className="rounded-ff-sm bg-ff-neutral-active px-3 py-1.5 ff-nav-label text-ff-ink">
                  All Meetings
                </span>
              </nav>
            </div>
          </div>

          {/* Transcript Highlight & Timestamp Distinction */}
          <div className="rounded-ff-md border border-ff-border bg-ff-surface p-5">
            <h2 className="ff-heading-section mb-4">5. Transcript Playback vs. Search Highlight</h2>
            <div className="space-y-3">
              <div className="rounded-ff-sm border border-ff-border-subtle bg-ff-active-bg p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center justify-center rounded-ff-sm bg-ff-avatar-indigo text-[11px] font-semibold text-white"
                    style={{ width: "var(--ff-speaker-avatar-size)", height: "var(--ff-speaker-avatar-size)" }}
                  >
                    A
                  </span>
                  <span className="ff-transcript-speaker">Alex Morgan</span>
                  <span className="ff-meta">·</span>
                  <button type="button" className="ff-timestamp">
                    00:18
                  </button>
                  <span className="ml-auto rounded-full bg-ff-surface px-2 py-0.5 text-[11px] font-medium text-ff-active-line border border-ff-border">
                    Active Playback Turn
                  </span>
                </div>
                <p className="mt-1.5 ff-transcript-text text-ff-active-line">
                  We finalized the transcript import validation before frontend integration.
                </p>
              </div>

              <div className="rounded-ff-sm border border-ff-border-subtle bg-ff-surface p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center justify-center rounded-ff-sm bg-[#10B981] text-[11px] font-semibold text-white"
                    style={{ width: "var(--ff-speaker-avatar-size)", height: "var(--ff-speaker-avatar-size)" }}
                  >
                    S
                  </span>
                  <span className="ff-transcript-speaker">Sarah Chen</span>
                  <span className="ff-meta">·</span>
                  <button type="button" className="ff-timestamp">
                    00:34
                  </button>
                  <span className="ml-auto ff-meta ff-tabular-time">Match 1/2</span>
                </div>
                <p className="mt-1.5 ff-transcript-text">
                  Next, we will test{" "}
                  <mark className="rounded-ff-xs bg-ff-search-match-bg px-1 text-ff-search-match-ink">
                    playback sync
                  </mark>{" "}
                  and highlight active segments accurately.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

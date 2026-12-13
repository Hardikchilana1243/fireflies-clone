export type MegaMenuId = "product" | "solutions" | "integration" | "resources";

export interface MegaMenuColumn {
  heading: string;
  items: {
    label: string;
    description: string;
    href: string;
    badge?: string;
  }[];
}

export interface MegaMenuConfig {
  id: MegaMenuId;
  label: string;
  columns: MegaMenuColumn[];
}

export const MEGA_MENUS: MegaMenuConfig[] = [
  {
    id: "product",
    label: "Product",
    columns: [
      {
        heading: "CAPTURE",
        items: [
          {
            label: "Meetings Library",
            description: "Search, filter by date or speaker, and review past calls",
            href: "/meetings",
          },
          {
            label: "Transcript Import",
            description: "Upload TXT/VTT transcripts or paste meeting notes",
            href: "/meetings?scope=uploads",
          },
          {
            label: "Meeting Notepad",
            description: "Two-pane summary, chapters, and synced transcript view",
            href: "/meetings/1",
          },
          {
            label: "Manual Creation",
            description: "Create structured meeting records from scratch",
            href: "/meetings",
          },
        ],
      },
      {
        heading: "INTELLIGENCE",
        items: [
          {
            label: "AI Summaries",
            description: "Structured overviews with persistent manual editing",
            href: "/meetings/1",
          },
          {
            label: "Key Topics & Chapters",
            description: "Clickable chapter timeline for instant navigation",
            href: "/meetings/1",
          },
          {
            label: "Transcript Search",
            description: "Match highlighting with next/previous jump navigation",
            href: "/meetings/1",
          },
          {
            label: "Regenerate Notes",
            description: "Heuristic summary and topic extraction on demand",
            href: "/meetings/1",
          },
        ],
      },
      {
        heading: "WORKFLOWS",
        items: [
          {
            label: "Action Items Manager",
            description: "Track owners, priorities, due dates, and completion",
            href: "/tasks",
          },
          {
            label: "Playback Sync",
            description: "Bidirectional timeline sync across transcript segments",
            href: "/meetings/1",
          },
          {
            label: "Home Feed",
            description: "Quick workspace overview and recent meeting shortcuts",
            href: "/home",
          },
        ],
      },
      {
        heading: "WORKSPACE",
        items: [
          {
            label: "Appearance & Settings",
            description: "Dark, Light, and System themes synced across routes",
            href: "/settings",
          },
          {
            label: "Seeded Dataset",
            description: "Explore 8 realistic meetings and 42 tracked action items",
            href: "/meetings",
            badge: "Demo Ready",
          },
        ],
      },
    ],
  },
  {
    id: "solutions",
    label: "Solutions",
    columns: [
      {
        heading: "MEETING TYPES",
        items: [
          {
            label: "Engineering Standups",
            description: "Track sprint blockers, owners, and release check-ins",
            href: "/meetings/1",
          },
          {
            label: "Client Discovery",
            description: "Review requirements, commitments, and follow-up tasks",
            href: "/meetings/2",
          },
          {
            label: "Product Reviews",
            description: "Navigate timestamped chapters and stakeholder feedback",
            href: "/meetings",
          },
        ],
      },
      {
        heading: "EXECUTION",
        items: [
          {
            label: "Cross-Meeting Tasks",
            description: "Filter tasks by completion status, priority, and assignee",
            href: "/tasks",
          },
          {
            label: "Summary Editing",
            description: "Refine meeting notes with persistent SQLite saves",
            href: "/meetings/1",
          },
        ],
      },
      {
        heading: "DISCOVERY",
        items: [
          {
            label: "Participant Filtering",
            description: "Narrow meetings by participant or date window",
            href: "/meetings",
          },
          {
            label: "Global Title Search",
            description: "Centered quick-jump search across saved meetings",
            href: "/meetings",
          },
        ],
      },
      {
        heading: "ARCHITECTURE",
        items: [
          {
            label: "No Login Wall",
            description: "Direct evaluator access to every workspace screen",
            href: "/meetings",
          },
        ],
      },
    ],
  },
  {
    id: "integration",
    label: "Integration",
    columns: [
      {
        heading: "SUPPORTED IMPORT",
        items: [
          {
            label: "VTT Captions Upload",
            description: "Parse speaker-labeled WebVTT captions with timestamps",
            href: "/meetings",
          },
          {
            label: "TXT Transcript Import",
            description: "Import formatted plain-text transcripts seamlessly",
            href: "/meetings",
          },
          {
            label: "Paste Transcript",
            description: "Paste raw notes and extract speakers automatically",
            href: "/meetings",
          },
        ],
      },
      {
        heading: "PLACEHOLDER INTEGRATIONS",
        items: [
          {
            label: "Calendar & Bots (Placeholder)",
            description: "Zoom, Google Meet & Calendar UI stays demo-scoped",
            href: "/settings",
            badge: "Placeholder",
          },
          {
            label: "CRM Sync (Placeholder)",
            description: "External OAuth connectors remain intentionally stubbed",
            href: "/settings",
            badge: "Placeholder",
          },
        ],
      },
      {
        heading: "STACK",
        items: [
          {
            label: "FastAPI + SQLAlchemy 2",
            description: "Typed REST API backed by SQLite & Alembic migrations",
            href: "/meetings",
          },
          {
            label: "Next.js App Router",
            description: "TypeScript UI with TanStack Query synchronization",
            href: "/meetings",
          },
        ],
      },
      {
        heading: "TRY IT NOW",
        items: [
          {
            label: "Open Live Workspace",
            description: "Jump straight into seeded SQLite meetings",
            href: "/meetings",
          },
        ],
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    columns: [
      {
        heading: "EXPLORE DEMO",
        items: [
          {
            label: "Meetings Library",
            description: "Browse seeded calls, filters, and CRUD controls",
            href: "/meetings",
          },
          {
            label: "Sample Notepad",
            description: "Inspect interactive transcript sync and playback",
            href: "/meetings/1",
          },
          {
            label: "Tasks Feed",
            description: "Create, edit, filter, and complete action items",
            href: "/tasks",
          },
        ],
      },
      {
        heading: "DOCUMENTATION",
        items: [
          {
            label: "Appearance Preferences",
            description: "Switch between Dark, Light, and System modes",
            href: "/settings",
          },
          {
            label: "Workspace Home",
            description: "Overview shortcuts and quick capture entry",
            href: "/home",
          },
        ],
      },
      {
        heading: "PROJECT NOTES",
        items: [
          {
            label: "Arcfront Assignment",
            description: "Educational clone built with honest scope boundaries",
            href: "#faq",
          },
        ],
      },
      {
        heading: "DEMO ONBOARDING",
        items: [
          {
            label: "Demo Sign In",
            description: "Fictional Alex Morgan preview without credential collection",
            href: "/login",
          },
          {
            label: "Demo Onboarding",
            description: "Quick product overview and direct SQLite workspace entry",
            href: "/signup",
          },
        ],
      },
    ],
  },
];

export const ROTATING_HERO_WORDS = ["Meetings", "Transcripts", "Summaries", "Tasks"] as const;

export interface ShowcaseTab {
  id: "library" | "transcript" | "summary" | "tasks";
  label: string;
  headline: string;
  subline: string;
  href: string;
  ctaLabel: string;
}

export const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: "library",
    label: "Meetings Library",
    headline: "Search, filter, and sort every meeting in SQLite",
    subline: "Filter by participant, date range, source, or title with instant URL synchronization.",
    href: "/meetings",
    ctaLabel: "Open Meetings Library",
  },
  {
    id: "transcript",
    label: "Transcript & Sync",
    headline: "Click any transcript line to seek playback immediately",
    subline: "Simulated drift-resistant timeline syncs active speaker turns, chapters, and playback rate.",
    href: "/meetings/1",
    ctaLabel: "Open Sample Notepad",
  },
  {
    id: "summary",
    label: "Summary & Chapters",
    headline: "Structured overviews, key topics, and persistent edits",
    subline: "Edit overview notes inline or regenerate heuristic intelligence with explicit overwrite confirmation.",
    href: "/meetings/1",
    ctaLabel: "Inspect Meeting Summary",
  },
  {
    id: "tasks",
    label: "Action Items",
    headline: "Track commitments across every conversation",
    subline: "Create, edit, prioritize, and complete action items directly inside meetings or the Tasks feed.",
    href: "/tasks",
    ctaLabel: "Open Tasks Manager",
  },
];

export interface FeatureStepItem {
  id: string;
  title: string;
  description: string;
  previewTitle: string;
  previewDate: string;
  bullets: { label: string; text: string }[];
}

export const REMEMBER_FEATURES: FeatureStepItem[] = [
  {
    id: "transcript",
    title: "Interactive Transcripts",
    description:
      "Every speaker turn is timestamped in milliseconds, editable, and synchronized with the media timeline.",
    previewTitle: "Engineering Weekly Standup",
    previewDate: "Seeded Meeting · 45 min · 4 participants",
    bullets: [
      {
        label: "Speaker Labels",
        text: "Distinct avatars and timestamps keep rapid technical handoffs clear.",
      },
      {
        label: "Click-to-Seek",
        text: "Click any line in the transcript panel to jump the playhead instantly.",
      },
    ],
  },
  {
    id: "summary",
    title: "AI Summary & Persistent Notes",
    description:
      "Structured overviews and bullet notes load immediately alongside transcripts and save cleanly to SQLite.",
    previewTitle: "Summary & Key Decisions",
    previewDate: "Heuristic / Manual Source Tracked",
    bullets: [
      {
        label: "Inline Editing",
        text: "Update meeting overview and detailed notes with instant cache invalidation.",
      },
      {
        label: "Safe Overwrite",
        text: "Regenerating intelligence explicitly confirms overwrite while keeping existing action items.",
      },
    ],
  },
  {
    id: "chapters",
    title: "Timestamped Chapters & Topics",
    description:
      "Jump directly to agenda shifts and filter key discussion topics without scrubbing blindly.",
    previewTitle: "Chapters & Discussion Topics",
    previewDate: "4 Timestamped Chapters · 5 Key Topics",
    bullets: [
      {
        label: "00:00 — Sprint Progress",
        text: "Frontend workspace polish, filter states, and keyboard accessibility.",
      },
      {
        label: "14:20 — API Integration",
        text: "SQLite foreign-key validation and Alembic migration checks.",
      },
    ],
  },
  {
    id: "import",
    title: "Paste & TXT/VTT Import",
    description:
      "Create new meetings from pasted notes or .txt/.vtt files with automatic speaker extraction.",
    previewTitle: "Transcript Ingestion Pipeline",
    previewDate: "POST /api/v1/meetings/import/file & /text",
    bullets: [
      {
        label: "Format Parsing",
        text: "Extracts speaker turns and timestamps cleanly from WebVTT and plain text.",
      },
      {
        label: "Auto Intelligence",
        text: "Generates initial heuristic summary, topics, chapters, and candidate action items.",
      },
    ],
  },
];

export const KNOWLEDGE_FEATURES: FeatureStepItem[] = [
  {
    id: "in-transcript-search",
    title: "Transcript Search & Highlighting",
    description:
      "Find exact phrases inside long meetings with literal match highlighting and previous/next match navigation.",
    previewTitle: 'Matches for "migration"',
    previewDate: "Case-insensitive literal phrase highlighting",
    bullets: [
      {
        label: "08:14 · Maya Chen",
        text: "Confirmed the Alembic migration checks run cleanly before seed verification.",
      },
      {
        label: "19:42 · Liam Patel",
        text: "Updated the schema migration guide and API contract docs.",
      },
    ],
  },
  {
    id: "library-filters",
    title: "Advanced Meetings Filtering",
    description:
      "Combine title queries, participant substrings, source tabs, and date ranges synced to URL query parameters.",
    previewTitle: "Filtered Library Results",
    previewDate: "GET /api/v1/meetings?participant=...&from=...",
    bullets: [
      {
        label: "Recency Sorting",
        text: "Toggle newest-first or oldest-first ordering backed by FastAPI queries.",
      },
      {
        label: "Persistent Reloads",
        text: "Shareable filter URLs preserve active search and facet state across refreshes.",
      },
    ],
  },
  {
    id: "task-feed",
    title: "Cross-Meeting Task Manager",
    description:
      "Manage open and completed tasks across every seeded or imported meeting with grouping and inline edits.",
    previewTitle: "Open Action Items",
    previewDate: "42 seeded tasks tracked in SQLite",
    bullets: [
      {
        label: "High Priority",
        text: "Verify mobile transcript responsiveness and keyboard focus rings.",
      },
      {
        label: "Medium Priority",
        text: "Export meeting summary and share updated documentation.",
      },
    ],
  },
  {
    id: "playback-sync",
    title: "Simulated Media Playback",
    description:
      "Test 1x–2x playback speed, skip controls, and auto-scroll transcript following even when no audio file is attached.",
    previewTitle: "Synchronized Player",
    previewDate: "Drift-resistant requestAnimationFrame timeline",
    bullets: [
      {
        label: "Truthful Simulation",
        text: "Clearly labeled simulated playback when media_url is empty, plus native HTML5 audio support.",
      },
      {
        label: "Auto-Follow Pause",
        text: "Manual transcript scrolling pauses auto-follow cleanly with a one-click Jump to Active cue.",
      },
    ],
  },
];

export const AUTOMATION_PILLARS = [
  {
    title: "Structured Summaries",
    description:
      "Deterministic heuristic extraction builds clean overviews, notes, chapters, and topics immediately after import.",
  },
  {
    title: "Instant Highlighting",
    description:
      "Search within any transcript to highlight every match, inspect occurrence counts, and jump directly to timestamps.",
  },
  {
    title: "Bidirectional Sync",
    description:
      "Single authoritative playback clock synchronizes the seek bar, active segment indicator, and chapter highlights.",
  },
  {
    title: "Persistent Task CRUD",
    description:
      "Create, assign, prioritize, edit, and complete action items in both the meeting Notepad and dedicated Tasks view.",
  },
];

export const USE_CASE_CARDS = [
  {
    role: "Engineering Standups",
    description:
      "Review sprint velocity, inspect blocker timestamps, and track engineering follow-ups with persistent action items.",
    href: "/meetings/1",
    accent: "from-indigo-500/25 to-purple-500/10",
  },
  {
    role: "Client Discovery",
    description:
      "Capture requirements verbatim, highlight key stakeholder phrases, and turn next steps into assigned tasks.",
    href: "/meetings/2",
    accent: "from-violet-500/25 to-fuchsia-500/10",
  },
  {
    role: "Product Reviews",
    description:
      "Organize milestone feedback by timestamped chapter so product and design stay aligned on every decision.",
    href: "/meetings",
    accent: "from-blue-500/25 to-indigo-500/10",
  },
  {
    role: "Tasks & Execution",
    description:
      "Filter 42+ seeded and custom action items across meetings by status, priority, or meeting origin.",
    href: "/tasks",
    accent: "from-purple-500/25 to-pink-500/10",
  },
];

export const INTEGRATION_CATEGORIES = [
  {
    title: "VTT & TXT Uploads",
    status: "Active",
    description:
      "Drag and drop .vtt or .txt transcripts with automated speaker and timestamp parsing.",
  },
  {
    title: "Pasted Transcripts",
    status: "Active",
    description:
      "Paste raw speaker-labeled conversations and create structured meetings in one click.",
  },
  {
    title: "SQLite + Alembic",
    status: "Active",
    description:
      "Relational persistence with foreign-key enforcement across 7 core meeting intelligence tables.",
  },
  {
    title: "Video Conferencing Bots",
    status: "Placeholder",
    description:
      "Zoom, Google Meet, and Microsoft Teams live capture controls are intentionally scoped as UI placeholders.",
  },
  {
    title: "Calendar & Email Sync",
    status: "Placeholder",
    description:
      "External OAuth calendar polling and automated recap emails remain out of scope for the local demo.",
  },
  {
    title: "CRM & External Tasks",
    status: "Placeholder",
    description:
      "Action items persist locally in SQLite without external HubSpot, Salesforce, or Jira API dependencies.",
  },
];

export const SECURITY_PILLARS = [
  {
    title: "Relational Foreign Keys",
    description:
      "SQLite PRAGMA foreign_keys enforcement guarantees safe cascades and speaker/assignee integrity within each meeting.",
  },
  {
    title: "Local-First Persistence",
    description:
      "Meetings, transcripts, edited summaries, and action items persist directly in local SQLite across browser refreshes.",
  },
  {
    title: "Honest Scope Boundaries",
    description:
      "Simulated playback, heuristic intelligence, and placeholder connectors are transparently labeled throughout the UI.",
  },
  {
    title: "Frictionless Demo Access",
    description:
      "Evaluators can launch directly into /meetings, /meetings/1, and /tasks with zero signup barriers.",
  },
];

export const CAPABILITY_HIGHLIGHTS = [
  {
    title: "Interactive Media Sync",
    subtitle: "Playback & Timeline",
    quote:
      "Single authoritative playback state drives simulated 1x–2x progression, click-to-seek segments, and chapter cues without timer drift.",
  },
  {
    title: "In-Transcript Search",
    subtitle: "Transcript Navigation",
    quote:
      "Case-insensitive literal matching highlights every term inside segments with previous/next navigation and match counters.",
  },
  {
    title: "Full Meeting & Task CRUD",
    subtitle: "Full-Stack · Phases 17–18",
    quote:
      "Upload TXT/VTT files, paste transcripts, edit metadata and summaries, and manage action items backed by FastAPI and SQLite.",
  },
];

export const FAQ_ITEMS = [
  {
    question: "What is this Fireflies.ai Clone?",
    answer:
      "This is an original, educational full-stack implementation built for the Arcfront SDE Fullstack hiring assignment using Next.js App Router, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy 2, Alembic, and SQLite.",
  },
  {
    question: "How do I open the workspace right away?",
    answer:
      "Click any 'Open Demo Workspace' button to launch /meetings immediately with 8 pre-seeded meetings, 291 transcript segments, and 42 action items—no account creation or login required.",
  },
  {
    question: "What transcript formats can I import?",
    answer:
      "You can upload .txt or .vtt transcript files, paste speaker-labeled text directly, or create manual meeting records. Live speech-to-text and external meeting bots are explicitly scoped as demo placeholders.",
  },
  {
    question: "How does media playback work without uploaded audio?",
    answer:
      "Seeded meetings without an attached audio file use a clearly labeled 'Simulated playback — no recording attached' timeline driven by requestAnimationFrame, supporting play/pause, seeking, 1x–2x speeds, and bidirectional transcript synchronization.",
  },
  {
    question: "Are summaries generated by an external AI API?",
    answer:
      "Initial summaries, key topics, chapters, and extracted action items are produced locally by a deterministic heuristic intelligence engine in FastAPI, and can be edited manually or regenerated with explicit confirmation.",
  },
  {
    question: "Where is data stored and does it persist across reloads?",
    answer:
      "Every meeting, participant, transcript segment, summary edit, and action item is persisted in a relational SQLite database with foreign-key enforcement and TanStack Query synchronization.",
  },
];

export const FOOTER_COLUMNS = [
  {
    heading: "Workspace",
    links: [
      { label: "Meetings Library", href: "/meetings" },
      { label: "Sample Notepad", href: "/meetings/1" },
      { label: "Action Items", href: "/tasks" },
      { label: "Workspace Home", href: "/home" },
      { label: "Settings & Theme", href: "/settings" },
    ],
  },
  {
    heading: "Workflows",
    links: [
      { label: "Transcript Search", href: "/meetings/1" },
      { label: "Playback Sync", href: "/meetings/1" },
      { label: "Summary Editing", href: "/meetings/1" },
      { label: "TXT / VTT Upload", href: "/meetings" },
      { label: "Paste Transcript", href: "/meetings" },
    ],
  },
  {
    heading: "Architecture",
    links: [
      { label: "Next.js App Router", href: "#showcase" },
      { label: "FastAPI REST API", href: "#features" },
      { label: "SQLite Persistence", href: "#security" },
      { label: "Heuristic Engine", href: "#automation" },
      { label: "Placeholder Scope", href: "#integrations" },
    ],
  },
  {
    heading: "Evaluation",
    links: [
      { label: "Engineering Standup", href: "/meetings/1" },
      { label: "Client Discovery", href: "/meetings/2" },
      { label: "Frequently Asked", href: "#faq" },
      { label: "Back to Top", href: "#top" },
    ],
  },
];

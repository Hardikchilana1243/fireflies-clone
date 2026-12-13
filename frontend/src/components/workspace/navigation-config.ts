export type NavIconKey =
  | "home"
  | "askfred"
  | "meetings"
  | "tasks"
  | "ai-skills"
  | "analytics"
  | "voice-agents"
  | "integrations"
  | "settings";

export interface WorkspaceNavItem {
  id: string;
  label: string;
  href: string;
  icon: NavIconKey;
  badge?: string;
  isPlaceholder?: boolean;
  matchPrefixes: string[];
}

export const DEFAULT_WORKSPACE_USER = {
  name: "Alex Morgan",
  shortName: "Alex",
  email: "alex.morgan@fireflies-demo.local",
  initials: "AM",
  avatarColor: "#5C6BC0",
  workspaceName: "Fireflies Demo Workspace",
  planLabel: "Local SQLite Demo",
} as const;

export const PRIMARY_NAV_ITEMS: WorkspaceNavItem[] = [
  {
    id: "home",
    label: "Home",
    href: "/home",
    icon: "home",
    isPlaceholder: true,
    matchPrefixes: ["/home"],
  },
  {
    id: "meetings",
    label: "Meetings",
    href: "/meetings",
    icon: "meetings",
    matchPrefixes: ["/meetings"],
  },
  {
    id: "tasks",
    label: "Tasks",
    href: "/tasks",
    icon: "tasks",
    matchPrefixes: ["/tasks"],
  },
  {
    id: "ai-skills",
    label: "AI Skills",
    href: "/ai-skills",
    icon: "ai-skills",
    isPlaceholder: true,
    matchPrefixes: ["/ai-skills"],
  },
];

export const SECONDARY_NAV_ITEMS: WorkspaceNavItem[] = [
  {
    id: "analytics",
    label: "Analytics",
    href: "/analytics",
    icon: "analytics",
    isPlaceholder: true,
    matchPrefixes: ["/analytics"],
  },
  {
    id: "voice-agents",
    label: "Voice Agents",
    href: "/voice-agents",
    icon: "voice-agents",
    isPlaceholder: true,
    matchPrefixes: ["/voice-agents"],
  },
  {
    id: "askfred",
    label: "AskFred",
    href: "/askfred",
    icon: "askfred",
    badge: "NEW",
    isPlaceholder: true,
    matchPrefixes: ["/askfred"],
  },
];

export const BOTTOM_NAV_ITEMS: WorkspaceNavItem[] = [
  {
    id: "integrations",
    label: "Integrations",
    href: "/integrations",
    icon: "integrations",
    isPlaceholder: true,
    matchPrefixes: ["/integrations"],
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: "settings",
    matchPrefixes: ["/settings"],
  },
];

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: "/home", title: "Home" },
  { prefix: "/meetings", title: "Meetings" },
  { prefix: "/tasks", title: "Tasks" },
  { prefix: "/settings", title: "Settings" },
  { prefix: "/askfred", title: "AskFred" },
  { prefix: "/ai-skills", title: "AI Skills" },
  { prefix: "/analytics", title: "Analytics" },
  { prefix: "/voice-agents", title: "Voice Agents" },
  { prefix: "/integrations", title: "Integrations" },
];

/** Resolve clean Fireflies topbar title from the active pathname. */
export function getWorkspacePageTitle(pathname: string): string {
  const matched = ROUTE_TITLES.find(
    (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)
  );
  return matched?.title ?? "Meetings";
}

"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Globe,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  Video,
} from "lucide-react";
import {
  Avatar,
  Badge,
  FieldLabel,
  Input,
  SearchInput,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import {
  useTheme,
  type ThemePreference,
} from "@/components/providers/theme-provider";
import { DEFAULT_WORKSPACE_USER } from "@/components/workspace";
import { cn } from "@/lib/cn";
import { API_BASE_URL } from "@/lib/constants";

type SettingsSection = "appearance" | "recording" | "ai" | "profile";

const SETTINGS_SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: "appearance", label: "Language & Appearance", icon: SlidersHorizontal },
  { id: "recording", label: "Recording & Privacy", icon: Video },
  { id: "ai", label: "AI Settings", icon: Sparkles },
  { id: "profile", label: "Profile & Workspace", icon: User },
];

const THEME_CARDS: Array<{
  id: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

/** Reference-matched Fireflies Settings interface (`23-appearance-dark.webp`, `24-appearance-light.webp`, `12-recording-privacy.webp`). */
export function SettingsViewClient() {
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section");
  const initialSection: SettingsSection =
    sectionParam === "profile"
      ? "profile"
      : sectionParam === "recording"
        ? "recording"
        : sectionParam === "ai"
          ? "ai"
          : "appearance";

  return <SettingsViewPanel key={initialSection} initialSection={initialSection} />;
}

function SettingsViewPanel({ initialSection }: { initialSection: SettingsSection }) {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const [scopeTab, setScopeTab] = React.useState<"personal" | "team">("personal");
  const [activeSection, setActiveSection] = React.useState<SettingsSection>(initialSection);
  const [settingsSearch, setSettingsSearch] = React.useState("");

  const visibleSections = SETTINGS_SECTIONS.filter((item) =>
    item.label.toLowerCase().includes(settingsSearch.trim().toLowerCase())
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
      {/* Left Settings Sidebar (`Personal | Team` + Category Links) */}
      <aside
        aria-label="Settings navigation"
        className="w-full shrink-0 space-y-4 lg:w-[250px]"
      >
        <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-3">
          <div className="flex items-center gap-2.5">
            <Avatar
              name={DEFAULT_WORKSPACE_USER.name}
              initials={DEFAULT_WORKSPACE_USER.initials}
              shape="square"
              size="sm"
              color={DEFAULT_WORKSPACE_USER.avatarColor}
            />
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-ff-heading">
                {DEFAULT_WORKSPACE_USER.email}
              </p>
              <p className="text-[11px] text-ff-ink-muted">
                {DEFAULT_WORKSPACE_USER.planLabel}
              </p>
            </div>
          </div>

          <Tabs
            value={scopeTab}
            onValueChange={(v) => setScopeTab(v as "personal" | "team")}
            className="mt-3"
          >
            <TabsList variant="segmented" className="grid w-full grid-cols-2">
              <TabsTrigger value="personal" variant="segmented" className="justify-center">
                Personal
              </TabsTrigger>
              <TabsTrigger value="team" variant="segmented" className="justify-center">
                Team
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <SearchInput
          aria-label="Search settings"
          value={settingsSearch}
          onValueChange={setSettingsSearch}
          placeholder="Search settings"
          className="h-8 text-[12px]"
        />

        <nav className="space-y-1">
          {visibleSections.map((section) => {
            const Icon = section.icon;
            const active = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "ff-motion-control flex h-9 w-full items-center gap-2.5 rounded-ff-sm px-3 text-left ff-nav-label",
                  active
                    ? "bg-ff-neutral-active text-ff-heading font-medium"
                    : "text-ff-ink-secondary hover:bg-ff-hover hover:text-ff-heading"
                )}
              >
                <Icon className="h-4 w-4 shrink-0 text-ff-ink-muted" aria-hidden="true" />
                <span className="truncate">{section.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Settings Content */}
      <div className="min-w-0 flex-1 space-y-4">
        {scopeTab === "team" ? (
          <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="ff-heading-section">Team Settings (Placeholder)</h2>
              <Badge variant="neutral">Permitted Placeholder</Badge>
            </div>
            <p className="mt-2 ff-body text-ff-ink-secondary">
              Multi-user organization billing, team seats, and role management are outside this
              single-workspace assignment scope. Switch back to Personal to manage Theme &amp;
              Appearance.
            </p>
          </div>
        ) : activeSection === "appearance" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="ff-heading-section">Language &amp; Appearance</h2>
                <p className="mt-0.5 ff-meta">
                  Appearance updates immediately across workspace panels and persists locally.
                </p>
              </div>
              <Badge variant="success">Live Theme Controls</Badge>
            </div>

            {/* Theme Selection Card (`23-appearance-dark.webp`, `24-appearance-light.webp`) */}
            <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-5">
              <div className="flex items-start gap-3">
                <Moon className="mt-0.5 h-4 w-4 shrink-0 text-ff-ink-muted" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-ff-heading">Theme</span>
                    <span className="rounded-ff-xs bg-ff-brand-tint px-1.5 py-0.5 text-[10px] font-semibold text-ff-brand-ink">
                      BETA
                    </span>
                    <span className="text-[11px] text-ff-ink-muted">
                      (Active: {resolvedTheme === "dark" ? "Dark" : "Light"})
                    </span>
                  </div>
                  <p className="mt-1 ff-meta">
                    Choose how the application looks. Select System to automatically match your
                    device settings.
                  </p>

                  <div
                    role="radiogroup"
                    aria-label="Application theme"
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:max-w-[420px]"
                  >
                    {THEME_CARDS.map((card) => {
                      const Icon = card.icon;
                      const selected = preference === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setPreference(card.id)}
                          className={cn(
                            "ff-motion-control flex flex-col items-center justify-center gap-2 rounded-ff-md border px-4 py-5 text-center",
                            selected
                              ? "border-ff-border-active bg-ff-brand-tint text-ff-brand-ink"
                              : "border-ff-border bg-ff-surface text-ff-ink hover:border-ff-border-strong hover:bg-ff-hover"
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          <span className="text-[13px] font-medium">{card.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Display Language Card */}
            <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-5">
              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-ff-ink-muted" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-ff-heading">
                      Display language
                    </span>
                    <span className="rounded-ff-xs bg-ff-brand-tint px-1.5 py-0.5 text-[10px] font-semibold text-ff-brand-ink">
                      BETA
                    </span>
                    <Badge variant="neutral">Placeholder</Badge>
                  </div>
                  <p className="mt-1 ff-meta">
                    Select the language to display in the app. Your meeting content is never
                    translated.
                  </p>
                  <div className="mt-3 max-w-[420px]">
                    <select
                      aria-label="Display language placeholder"
                      defaultValue="en"
                      disabled
                      className="h-9 w-full rounded-ff-sm border border-ff-border bg-ff-input px-3 text-[13px] text-ff-ink"
                    >
                      <option value="en">English (Default)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : activeSection === "recording" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="ff-heading-section">Recording &amp; Privacy</h2>
              <Badge variant="neutral">Permitted Placeholder</Badge>
            </div>
            <div className="space-y-4 rounded-ff-md border border-ff-border bg-ff-subcard p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[13px] font-semibold text-ff-heading">
                    Auto-record meetings
                  </p>
                  <p className="mt-0.5 ff-meta">
                    Calendar bot auto-join is disabled in this demo assignment; meetings are created
                    via transcript import or manual forms.
                  </p>
                </div>
                <Badge variant="neutral">Placeholder</Badge>
              </div>
              <div className="border-t border-ff-border-subtle pt-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[13px] font-semibold text-ff-heading">
                    Meeting language
                  </p>
                  <p className="mt-0.5 ff-meta">English (Global) — TXT/VTT transcript import</p>
                </div>
              </div>
            </div>
          </div>
        ) : activeSection === "ai" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="ff-heading-section">AI Settings</h2>
              <Badge variant="brand">Active on Backend</Badge>
            </div>
            <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-5 space-y-2">
              <p className="text-[13px] font-semibold text-ff-heading">
                Deterministic Intelligence Engine
              </p>
              <p className="ff-meta">
                Imported TXT/VTT and pasted transcripts automatically generate structured overview,
                notes, action items, key topics, and timestamped chapters without external LLM keys.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="ff-heading-section">Profile &amp; Workspace</h2>
              <Badge variant="neutral">Permitted Placeholder</Badge>
            </div>
            <div className="rounded-ff-md border border-ff-border bg-ff-subcard p-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="settings-display-name">Display Name</FieldLabel>
                  <Input
                    id="settings-display-name"
                    className="mt-1.5"
                    defaultValue={DEFAULT_WORKSPACE_USER.name}
                    readOnly
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="settings-email">Demo Email</FieldLabel>
                  <Input
                    id="settings-email"
                    className="mt-1.5"
                    defaultValue={DEFAULT_WORKSPACE_USER.email}
                    readOnly
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-border-subtle pt-3">
                <span className="ff-meta">Workspace API Target</span>
                <code className="rounded-ff-xs bg-ff-neutral-active px-2 py-0.5 text-[11px] text-ff-ink">
                  {API_BASE_URL}
                </code>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

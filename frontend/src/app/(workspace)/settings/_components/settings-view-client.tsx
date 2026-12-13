"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Avatar,
  Badge,
  FieldLabel,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { API_BASE_URL } from "@/lib/constants";
import { DEFAULT_WORKSPACE_USER } from "@/components/workspace";

/** Placeholder settings tabs (`Personal`, `AI Settings`, `Workspace`) matching Fireflies navigation. */
export function SettingsViewClient() {
  const searchParams = useSearchParams();
  const sectionKey = searchParams.get("section") ?? "default";
  return <SettingsTabsPanel key={sectionKey} />;
}

function SettingsTabsPanel() {
  const [activeTab, setActiveTab] = React.useState("personal");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 lg:px-6">
      <div className="rounded-ff-md border border-ff-border bg-ff-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ff-border-subtle pb-4">
          <div>
            <h2 className="ff-heading-page text-[18px]">Workspace &amp; Account Settings</h2>
            <p className="mt-1 ff-meta">
              Settings and profile controls are explicit assignment placeholders for the default
              logged-in workspace user.
            </p>
          </div>
          <Badge variant="neutral">Permitted Placeholder</Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList variant="underline">
            <TabsTrigger value="personal" variant="underline">
              Personal
            </TabsTrigger>
            <TabsTrigger value="ai" variant="underline">
              AI Settings
            </TabsTrigger>
            <TabsTrigger value="workspace" variant="underline">
              Workspace
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="pt-2">
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-ff-sm border border-ff-border-subtle bg-ff-rail p-3.5">
                <Avatar
                  name={DEFAULT_WORKSPACE_USER.name}
                  initials="M"
                  shape="square"
                  size="md"
                  color={DEFAULT_WORKSPACE_USER.avatarColor}
                />
                <div>
                  <p className="ff-row-title">{DEFAULT_WORKSPACE_USER.name}</p>
                  <p className="ff-meta">{DEFAULT_WORKSPACE_USER.email}</p>
                </div>
              </div>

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
            </div>
          </TabsContent>

          <TabsContent value="ai" className="pt-2">
            <div className="rounded-ff-sm border border-ff-border-subtle bg-ff-rail p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="ff-nav-label text-ff-heading">
                  Deterministic Intelligence Engine
                </span>
                <Badge variant="brand">Active on Backend</Badge>
              </div>
              <p className="ff-meta">
                Imported TXT/VTT and pasted transcripts automatically generate overview, structured
                notes, action items, key topics, and timestamped chapters without external LLM keys.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="workspace" className="pt-2">
            <div className="rounded-ff-sm border border-ff-border-subtle bg-ff-rail p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="ff-nav-label text-ff-heading">Workspace API Target</span>
                <code className="rounded-ff-xs bg-ff-neutral-active px-2 py-0.5 text-[11px] text-ff-ink">
                  {API_BASE_URL}
                </code>
              </div>
              <p className="ff-meta">
                Authentication, SSO, billing, and multi-tenant organization roles are intentionally
                omitted per Arcfront assignment specification.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

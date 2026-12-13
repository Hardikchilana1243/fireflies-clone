"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, Layers, Mic, Plus, Upload, Video } from "lucide-react";
import { Badge, Button, IconButton, notify } from "@/components/ui";

/** Lightweight Home workspace screen matching `01-home-dark.webp` as an explicit non-mandatory placeholder. */
export default function HomePlaceholderPage() {
  const [draft, setDraft] = React.useState("");

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-4 py-10">
      <div className="mb-3 flex items-center gap-2">
        <Badge variant="neutral">Permitted Placeholder</Badge>
      </div>

      <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ff-heading">
        How can I help you today?
      </h2>

      {/* Reference-matched Composer Card (`01-home-dark.webp`) */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          notify.info("Home AI assistant is an optional placeholder", {
            description: "Use the Meetings Library to inspect transcripts, summaries, and tasks.",
          });
        }}
        className="mt-6 w-full rounded-ff-lg border border-ff-border-strong bg-ff-subcard p-4"
      >
        <input
          type="text"
          aria-label="Home assistant prompt placeholder"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask, find, or tell me what to do next"
          className="w-full bg-transparent text-[14px] text-ff-heading placeholder:text-ff-ink-muted focus:outline-none"
        />

        <div className="mt-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <IconButton
              aria-label="Add attachment placeholder"
              variant="ghost"
              size="sm"
              onClick={() => notify.info("Assistant attachments are placeholders.")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <IconButton
              aria-label="AI skills placeholder"
              variant="ghost"
              size="sm"
              onClick={() => notify.info("Assistant skills are placeholders.")}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
          <div className="flex items-center gap-2">
            <IconButton aria-label="Voice input placeholder" variant="ghost" size="sm" disabled>
              <Mic className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <button
              type="submit"
              aria-label="Submit home prompt placeholder"
              className="ff-motion-control inline-flex h-8 w-8 items-center justify-center rounded-ff-sm bg-ff-brand text-white hover:bg-ff-brand-hover"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </form>

      {/* Quick Action Cards matching `01-home-dark.webp` without real OAuth */}
      <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href="/meetings"
          className="ff-motion-control rounded-ff-md border border-ff-border bg-ff-subcard p-3.5 hover:border-ff-border-strong hover:bg-ff-hover"
        >
          <Video className="h-4 w-4 text-ff-brand-ink" aria-hidden="true" />
          <p className="mt-2.5 text-[13px] font-semibold text-ff-heading">Open Meetings</p>
          <p className="mt-0.5 text-[11px] text-ff-ink-muted">View 8 persisted SQLite meetings</p>
        </Link>

        <Link
          href="/meetings?source=uploaded"
          className="ff-motion-control rounded-ff-md border border-ff-border bg-ff-subcard p-3.5 hover:border-ff-border-strong hover:bg-ff-hover"
        >
          <Upload className="h-4 w-4 text-ff-success" aria-hidden="true" />
          <p className="mt-2.5 text-[13px] font-semibold text-ff-heading">Transcript Uploads</p>
          <p className="mt-0.5 text-[11px] text-ff-ink-muted">TXT/VTT transcript import flow</p>
        </Link>

        <Link
          href="/settings"
          className="ff-motion-control rounded-ff-md border border-ff-border bg-ff-subcard p-3.5 hover:border-ff-border-strong hover:bg-ff-hover"
        >
          <Layers className="h-4 w-4 text-ff-ink-secondary" aria-hidden="true" />
          <p className="mt-2.5 text-[13px] font-semibold text-ff-heading">Theme &amp; Settings</p>
          <p className="mt-0.5 text-[11px] text-ff-ink-muted">Switch Dark, Light, or System</p>
        </Link>
      </div>

      <div className="mt-6">
        <Link href="/meetings">
          <Button
            variant="primary"
            size="md"
            trailingIcon={<ArrowRight className="h-4 w-4" />}
          >
            Go to Meetings Library
          </Button>
        </Link>
      </div>
    </div>
  );
}

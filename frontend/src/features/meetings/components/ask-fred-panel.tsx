"use client";

import * as React from "react";
import {
  ArrowUp,
  Bot,
  Calendar,
  Layers,
  MessageSquare,
  Mic,
  PanelRightClose,
  Pin,
  Plus,
  Sparkles,
  SquareCheck,
  Target,
  X,
} from "lucide-react";
import { IconButton, Tooltip, notify } from "@/components/ui";
import { DEFAULT_WORKSPACE_USER } from "@/components/workspace/navigation-config";
import { cn } from "@/lib/cn";

export interface AskFredPanelProps {
  scopeLabel?: string;
  onClosePanel?: () => void;
  className?: string;
}

const PROMPT_SUGGESTIONS = [
  { id: "initiatives", label: "Key initiatives", icon: Pin },
  { id: "action-items", label: "My action items", icon: SquareCheck },
  { id: "decisions", label: "Key decisions", icon: Target },
] as const;

/** Reference-matched right-side Ask Fred placeholder panel (`06-my-meetings.webp`, `07-all-meetings.webp`). */
export function AskFredPanel({
  scopeLabel = "All Meetings",
  onClosePanel,
  className,
}: AskFredPanelProps) {
  const [showSlackCard, setShowSlackCard] = React.useState(true);
  const [showSchedulerCard, setShowSchedulerCard] = React.useState(true);
  const [promptValue, setPromptValue] = React.useState("");
  const [placeholderNotice, setPlaceholderNotice] = React.useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setPlaceholderNotice(
      "Ask Fred conversational AI chat is an optional placeholder outside the mandatory assignment scope."
    );
  };

  return (
    <aside
      aria-label="Ask Fred assistant panel"
      className={cn(
        "flex h-full w-[320px] shrink-0 flex-col border-l border-ff-border bg-ff-surface 2xl:w-[368px]",
        className
      )}
    >
      {/* Panel Header (`07-all-meetings.webp`) */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-ff-border px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-ff-sm bg-ff-brand-tint text-ff-brand-ink">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="ff-nav-label font-semibold text-ff-heading">Ask Fred</span>
          <span className="rounded-ff-xs border border-ff-border bg-ff-subcard px-1.5 py-0.5 text-[10px] font-medium text-ff-ink-muted">
            Placeholder
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip content="Chat history (Placeholder)" side="bottom">
            <IconButton
              aria-label="Ask Fred chat history placeholder"
              variant="ghost"
              size="sm"
              onClick={() =>
                setPlaceholderNotice(
                  "Ask Fred conversation history is an optional placeholder and does not call external AI services."
                )
              }
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>
          <Tooltip content="New chat" side="bottom">
            <IconButton
              aria-label="Reset Ask Fred draft"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPromptValue("");
                setPlaceholderNotice(null);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </Tooltip>
          {onClosePanel ? (
            <Tooltip content="Collapse Ask Fred panel" side="bottom">
              <IconButton
                aria-label="Collapse Ask Fred panel"
                variant="ghost"
                size="sm"
                onClick={onClosePanel}
              >
                <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {/* Scrollable Cards, Greeting & Prompt Suggestions */}
      <div className="ff-scroll-region flex-1 space-y-4 px-4 py-4">
        {showSlackCard ? (
          <div className="relative rounded-ff-md border border-ff-brand-tint-hover bg-ff-brand-tint/55 p-3">
            <button
              type="button"
              aria-label="Dismiss Slack and Gmail suggestion card"
              onClick={() => setShowSlackCard(false)}
              className="ff-motion-control absolute right-2 top-2 rounded-ff-xs p-0.5 text-ff-ink-muted hover:bg-ff-neutral-active hover:text-ff-heading"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <div className="flex items-start gap-2.5 pr-5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-ff-sm border border-ff-border bg-ff-subcard text-[11px] font-semibold text-ff-heading">
                S/M
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] leading-[1.45] text-ff-ink">
                  <span className="font-semibold text-ff-heading">Connect Slack and Gmail</span>
                  <span className="text-ff-ink-secondary"> — get answers with full context.</span>
                </p>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      notify.info("External integrations are permitted placeholders", {
                        description:
                          "Slack and Gmail OAuth integrations are outside this local assignment scope.",
                      })
                    }
                    className="text-[12px] font-medium text-ff-brand-ink hover:underline"
                  >
                    Connect
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {showSchedulerCard ? (
          <div className="relative rounded-ff-md border border-ff-border bg-ff-subcard p-3">
            <button
              type="button"
              aria-label="Dismiss Scheduler suggestion card"
              onClick={() => setShowSchedulerCard(false)}
              className="ff-motion-control absolute right-2 top-2 rounded-ff-xs p-0.5 text-ff-ink-muted hover:bg-ff-neutral-active hover:text-ff-heading"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2.5 pr-5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ff-sm bg-ff-brand-tint text-ff-brand-ink">
                <Calendar className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold text-ff-heading">Fireflies Scheduler</p>
                <p className="mt-0.5 text-[11px] text-ff-ink-secondary">
                  Booking link integration (Placeholder){" "}
                  <button
                    type="button"
                    onClick={() =>
                      notify.info("Scheduler is a permitted placeholder", {
                        description: "Calendar booking sync is outside the assignment scope.",
                      })
                    }
                    className="font-medium text-ff-brand-ink underline underline-offset-2"
                  >
                    Try Now
                  </button>
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Greeting Block */}
        <div className="pt-2">
          <Sparkles className="h-5 w-5 text-ff-success" aria-hidden="true" />
          <h2 className="mt-3 text-[15px] font-semibold text-ff-heading">
            Hi {DEFAULT_WORKSPACE_USER.shortName}!
          </h2>
          <p className="mt-0.5 text-[14px] font-medium text-ff-ink-secondary">
            Get ready for your meeting
          </p>
        </div>

        {/* Suggested Prompt Pills */}
        <div className="space-y-2 pt-1">
          {PROMPT_SUGGESTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPromptValue(item.label);
                  setPlaceholderNotice(
                    "Conversational meeting AI chat is an optional placeholder; real meeting summaries, topics, chapters, and action items live inside each Meeting Notepad."
                  );
                }}
                className="ff-motion-control flex items-center gap-2 rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2 text-[12px] font-medium text-ff-ink hover:border-ff-border-strong hover:bg-ff-hover hover:text-ff-heading"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-ff-brand-ink" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {placeholderNotice ? (
          <div
            role="status"
            className="rounded-ff-sm border border-ff-border bg-ff-subcard px-3 py-2.5 text-[12px] leading-[1.45] text-ff-ink-secondary"
          >
            {placeholderNotice}
          </div>
        ) : null}
      </div>

      {/* Bottom Ask Fred Composer (`#292929` dark / subtle neutral light) */}
      <div className="shrink-0 p-3 pt-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-ff-md border border-ff-border-strong bg-ff-composer p-3"
        >
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-ff-ink-secondary">
            <span>#</span>
            <span className="truncate">{scopeLabel}</span>
          </div>

          <input
            type="text"
            aria-label="Ask Fred prompt placeholder"
            value={promptValue}
            onChange={(e) => setPromptValue(e.target.value)}
            placeholder="Ask anything. Type / to run AI skills."
            className="w-full bg-transparent text-[13px] text-ff-heading placeholder:text-ff-ink-muted focus:outline-none"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Tooltip content="Attach context (Placeholder)" side="top">
                <IconButton
                  aria-label="Attach context placeholder"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setPlaceholderNotice("Ask Fred context attachments are placeholders.")
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              </Tooltip>
              <Tooltip content="AI skills selector (Placeholder)" side="top">
                <IconButton
                  aria-label="AI skills selector placeholder"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setPlaceholderNotice("Custom AI skills prompts are placeholders.")
                  }
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              </Tooltip>
            </div>

            <div className="flex items-center gap-1.5">
              <Tooltip content="Voice input (Placeholder)" side="top">
                <IconButton
                  aria-label="Voice input placeholder"
                  variant="ghost"
                  size="sm"
                  disabled
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              </Tooltip>
              <button
                type="submit"
                aria-label="Send Ask Fred placeholder prompt"
                className="ff-motion-control inline-flex h-7 w-7 items-center justify-center rounded-ff-sm bg-ff-brand text-white hover:bg-ff-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </aside>
  );
}

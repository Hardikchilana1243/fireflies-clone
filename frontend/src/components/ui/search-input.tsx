"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  onClear?: () => void;
  shortcutHint?: string;
  error?: boolean;
  containerClassName?: string;
  /** Enables reference-style horizontal expansion transition (`ff-motion-search`). */
  expanded?: boolean;
}

/** Fireflies-style search input (`#F9FAFB` fill, leading search icon, optional `Ctrl + K` badge, and clear button). */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      className,
      containerClassName,
      value,
      onValueChange,
      onClear,
      shortcutHint,
      error = false,
      expanded,
      disabled = false,
      placeholder = "Search...",
      ...props
    },
    ref
  ) => {
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    const hasValue = value.length > 0;

    const handleClear = () => {
      onValueChange("");
      onClear?.();
      inputRef.current?.focus();
    };

    return (
      <div
        className={cn(
          "relative flex items-center",
          expanded !== undefined && (expanded ? "w-[260px]" : "w-[176px]"),
          containerClassName
        )}
      >
        <Search
          className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ff-ink-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          disabled={disabled}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={error || undefined}
          data-state={expanded === undefined ? undefined : expanded ? "open" : "closed"}
          className={cn(
            "ff-motion-search h-[var(--ff-input-height)] w-full rounded-ff-sm border bg-ff-input pl-8 ff-nav-label text-ff-heading placeholder:text-ff-ink-disabled",
            "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none",
            shortcutHint && !hasValue ? "pr-[72px]" : "pr-8",
            "focus-visible:bg-ff-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-focus-ring/25",
            error
              ? "border-ff-danger focus-visible:border-ff-danger focus-visible:ring-ff-danger/20"
              : "border-ff-border focus-visible:border-ff-border-active",
            className
          )}
          {...props}
        />

        {shortcutHint && !hasValue ? (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2 rounded-ff-xs border border-ff-border bg-ff-surface px-1.5 py-0.5 text-[11px] leading-none font-medium text-ff-ink-muted"
          >
            {shortcutHint}
          </kbd>
        ) : null}

        <button
          type="button"
          onClick={handleClear}
          disabled={disabled || !hasValue}
          tabIndex={hasValue && !disabled ? 0 : -1}
          aria-label="Clear search"
          aria-hidden={!hasValue}
          data-state={hasValue ? "open" : "closed"}
          className="ff-motion-search-clear ff-motion-control absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded-ff-xs text-ff-ink-muted hover:bg-ff-neutral-active hover:text-ff-heading"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";

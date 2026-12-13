"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import type { TextMatchRange } from "../utils/transcript-search";

export interface HighlightedTextProps {
  text: string;
  ranges?: readonly TextMatchRange[];
  isSelectedMatch?: boolean;
}

/**
 * Safely renders transcript text with highlighted `<mark>` ranges using React text nodes only.
 * Never uses `dangerouslySetInnerHTML`, preserving original capitalization and punctuation.
 */
export function HighlightedText({
  text,
  ranges,
  isSelectedMatch = false,
}: HighlightedTextProps) {
  if (!ranges || ranges.length === 0) {
    return <>{text}</>;
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (let i = 0; i < ranges.length; i += 1) {
    const { start, end } = ranges[i];
    if (start > cursor) {
      nodes.push(text.slice(cursor, start));
    }
    nodes.push(
      <mark
        key={`m-${start}-${end}`}
        data-search-match="true"
        className={cn(
          "rounded-[2px] bg-ff-search-match-bg px-0.5 text-ff-search-match-ink",
          isSelectedMatch && "font-semibold ring-1 ring-ff-brand"
        )}
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return <>{nodes}</>;
}

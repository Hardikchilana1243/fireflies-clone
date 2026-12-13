import * as React from "react";
import { cn } from "@/lib/cn";

const FALLBACK_AVATAR_COLORS = [
  "#5C6BC0", // Reference Fireflies indigo square
  "#6938EF", // Brand purple
  "#0EA5E9",
  "#10B981",
  "#EC4899",
  "#F59E0B",
] as const;

/** Extract 1–2 uppercase initials cleanly from a participant or meeting display name. */
export function getAvatarInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/** Pick a stable Fireflies-compatible background tint when no participant `avatar_color` is provided. */
export function getDeterministicAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_AVATAR_COLORS[hash % FALLBACK_AVATAR_COLORS.length];
}

export type AvatarShape = "square" | "circle";
export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> {
  name: string;
  color?: string | null;
  shape?: AvatarShape;
  size?: AvatarSize;
  /** Override auto-computed 1–2 character initials (e.g., single-letter `M` meeting badge). */
  initials?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "h-[var(--ff-speaker-avatar-size)] w-[var(--ff-speaker-avatar-size)] text-[10px]",
  md: "h-[var(--ff-meeting-avatar-size)] w-[var(--ff-meeting-avatar-size)] text-[13px]",
  lg: "h-10 w-10 text-[14px]",
};

/** Local deterministic initial avatar (`36px` square for meetings, `24px` circle for speakers/groups). */
export function Avatar({
  name,
  color,
  shape = "circle",
  size = "sm",
  initials,
  className,
  style,
  ...props
}: AvatarProps) {
  const label = initials ?? getAvatarInitials(name);
  const bg = color?.trim() || getDeterministicAvatarColor(name);

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-semibold leading-none text-white select-none",
        shape === "circle" ? "rounded-full" : "rounded-ff-sm",
        SIZE_CLASSES[size],
        className
      )}
      style={{ backgroundColor: bg, ...style }}
      {...props}
    >
      {label}
    </span>
  );
}

export interface AvatarParticipant {
  id?: string | number;
  name: string;
  color?: string | null;
}

export interface AvatarGroupProps {
  participants: AvatarParticipant[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}

/** Compact overlapping circular avatar stack with `+N` overflow indicator and accessible participant summary. */
export function AvatarGroup({
  participants,
  max = 3,
  size = "sm",
  className,
}: AvatarGroupProps) {
  const visible = participants.slice(0, max);
  const remaining = Math.max(0, participants.length - visible.length);

  if (participants.length === 0) return null;

  return (
    <div
      className={cn("inline-flex items-center -space-x-1.5", className)}
      aria-label={`Participants: ${participants.map((p) => p.name).join(", ")}`}
    >
      {visible.map((participant, idx) => (
        <Avatar
          key={participant.id ?? `${participant.name}-${idx}`}
          name={participant.name}
          color={participant.color}
          shape="circle"
          size={size}
          className="ring-2 ring-ff-surface"
        />
      ))}
      {remaining > 0 ? (
        <span
          title={`${remaining} more participant${remaining === 1 ? "" : "s"}`}
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full border border-ff-border bg-ff-neutral-active font-semibold text-ff-ink-secondary ring-2 ring-ff-surface",
            SIZE_CLASSES[size]
          )}
        >
          +{remaining}
        </span>
      ) : null}
    </div>
  );
}

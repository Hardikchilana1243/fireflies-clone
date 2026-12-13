import type { ActionItemFeedItem } from "@/lib/api";
import { formatSourceLabel } from "@/features/meetings/utils/format-meeting";

export type TaskGroupByOption =
  | "Created date"
  | "Due date"
  | "Status"
  | "Source";

export interface TaskGroup {
  key: string;
  label: string;
  items: ActionItemFeedItem[];
}

function formatUtcDateHeading(
  isoDateKey: string,
  todayKey: string,
  yesterdayKey: string
): string {
  if (todayKey && isoDateKey === todayKey) return "Today";
  if (yesterdayKey && isoDateKey === yesterdayKey) return "Yesterday";
  const parsed = new Date(`${isoDateKey}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDateKey;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

/** Group cross-meeting action items truthfully using persisted timestamps, due dates, status, and meeting source. */
export function groupActionItemFeed(
  items: readonly ActionItemFeedItem[],
  groupBy: TaskGroupByOption,
  todayKey = ""
): TaskGroup[] {
  if (items.length === 0) return [];

  let yesterdayKey = "";
  if (todayKey) {
    const parsedToday = new Date(`${todayKey}T00:00:00Z`);
    if (!Number.isNaN(parsedToday.getTime())) {
      yesterdayKey = new Date(parsedToday.getTime() - 86_400_000)
        .toISOString()
        .slice(0, 10);
    }
  }

  if (groupBy === "Status") {
    const todo = items.filter((item) => !item.is_completed);
    const done = items.filter((item) => item.is_completed);
    const groups: TaskGroup[] = [];
    if (todo.length > 0) groups.push({ key: "todo", label: "To do", items: todo });
    if (done.length > 0) groups.push({ key: "done", label: "Done", items: done });
    return groups;
  }

  if (groupBy === "Source") {
    const order: Array<ActionItemFeedItem["meeting_source"]> = [
      "seeded",
      "uploaded",
      "manual",
    ];
    return order
      .map((source) => ({
        key: source,
        label: formatSourceLabel(source),
        items: items.filter((item) => item.meeting_source === source),
      }))
      .filter((group) => group.items.length > 0);
  }

  if (groupBy === "Due date") {
    const overdue: ActionItemFeedItem[] = [];
    const dueToday: ActionItemFeedItem[] = [];
    const upcoming: ActionItemFeedItem[] = [];
    const noDueDate: ActionItemFeedItem[] = [];

    for (const item of items) {
      if (!item.due_date) {
        noDueDate.push(item);
      } else if (item.due_date < todayKey && !item.is_completed) {
        overdue.push(item);
      } else if (item.due_date === todayKey) {
        dueToday.push(item);
      } else if (item.due_date > todayKey) {
        upcoming.push(item);
      } else {
        // Past due date on completed item
        overdue.push(item);
      }
    }

    const groups: TaskGroup[] = [];
    if (overdue.length > 0) groups.push({ key: "overdue", label: "Overdue / Past due", items: overdue });
    if (dueToday.length > 0) groups.push({ key: "due-today", label: "Due today", items: dueToday });
    if (upcoming.length > 0) groups.push({ key: "upcoming", label: "Upcoming", items: upcoming });
    if (noDueDate.length > 0) groups.push({ key: "no-due", label: "No due date", items: noDueDate });
    return groups;
  }

  // Default: Created date (newest UTC day first)
  const buckets = new Map<string, ActionItemFeedItem[]>();
  for (const item of items) {
    const dayKey = item.created_at.slice(0, 10);
    const list = buckets.get(dayKey);
    if (list) {
      list.push(item);
    } else {
      buckets.set(dayKey, [item]);
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dayKey, groupItems]) => ({
      key: `created-${dayKey}`,
      label: formatUtcDateHeading(dayKey, todayKey, yesterdayKey),
      items: groupItems,
    }));
}

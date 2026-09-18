import type { QuadrantId } from "@/lib/data";

// Visual treatment per quadrant (DESIGN.md §10). Class strings are literals
// so Tailwind picks them up in the build scan.

export interface QuadrantStyle {
  id: Exclude<QuadrantId, 0>;
  label: string;
  hint: string;
  container: string;
  dot: string;
  title: string;
  hintText: string;
  count: string;
  /** Drop-target highlight ring while dragging over the quadrant. */
  ring: string;
  /** Solid fill for scheduled blocks on the calendar (FR-C2). */
  fill: string;
  /** D11: hollow/dashed style for blocks of archived tasks. */
  hollow: string;
  /** Designed empty-state hint shown when the quadrant has no tasks. */
  emptyHint: string;
  cardText?: string;
}

export const QUADRANTS: QuadrantStyle[] = [
  {
    id: 1,
    label: "Do",
    hint: "urgent + important",
    // Quieter containers (2026-09): the dot, title, and count carry the
    // quadrant's color; the box itself stays neutral like the inbox.
    container: "border-border bg-card",
    dot: "bg-red-500",
    title: "text-red-700 dark:text-red-400",
    hintText: "text-muted-foreground",
    count: "bg-red-200/70 text-red-800 dark:bg-red-900/60 dark:text-red-300",
    ring: "ring-red-400 dark:ring-red-500",
    fill: "border-red-700 bg-red-500/90 text-white dark:border-red-500 dark:bg-red-600/80",
    hollow:
      "border-red-500/60 text-red-700 dark:border-red-400/60 dark:text-red-400",
    emptyHint: "Urgent + important. Breathe — nothing on fire.",
  },
  {
    id: 2,
    label: "Schedule",
    hint: "important, not urgent",
    container: "border-border bg-card",
    dot: "bg-blue-500",
    title: "text-blue-700 dark:text-blue-400",
    hintText: "text-muted-foreground",
    count:
      "bg-blue-200/70 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300",
    ring: "ring-blue-400 dark:ring-blue-500",
    fill: "border-blue-700 bg-blue-500/90 text-white dark:border-blue-500 dark:bg-blue-600/80",
    hollow:
      "border-blue-500/60 text-blue-700 dark:border-blue-400/60 dark:text-blue-400",
    emptyHint: "Important, not urgent — drag tasks here to protect focus time.",
  },
  {
    id: 3,
    label: "Delegate",
    hint: "urgent, not important",
    container: "border-border bg-card",
    dot: "bg-amber-500",
    title: "text-amber-700 dark:text-amber-400",
    hintText: "text-muted-foreground",
    count:
      "bg-amber-200/70 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300",
    ring: "ring-amber-400 dark:ring-amber-500",
    fill: "border-amber-700 bg-amber-500/90 text-white dark:border-amber-500 dark:bg-amber-600/80",
    hollow:
      "border-amber-500/60 text-amber-700 dark:border-amber-400/60 dark:text-amber-400",
    emptyHint: "Urgent but not yours? Park it here to delegate.",
  },
  {
    id: 4,
    label: "Delete",
    hint: "neither",
    container: "border-border bg-card",
    dot: "bg-zinc-400",
    title: "text-zinc-600 dark:text-zinc-400",
    hintText: "text-muted-foreground",
    count: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
    ring: "ring-zinc-400 dark:ring-zinc-500",
    fill: "border-zinc-600 bg-zinc-500/90 text-white dark:border-zinc-500 dark:bg-zinc-600/80",
    hollow: "border-zinc-500/60 text-zinc-600 dark:text-zinc-400",
    emptyHint: "Neither urgent nor important. Deleting here is a win.",
    cardText: "text-muted-foreground",
  },
];

export function quadrantById(id: QuadrantId): QuadrantStyle | undefined {
  return QUADRANTS.find((q) => q.id === id);
}

/** FR-M6: Q1 with more than this many active tasks shows a warning. */
export const Q1_OVERLOAD_THRESHOLD = 5;

/** Overload banner text for a quadrant, or null when the load is healthy. */
export function overloadWarning(
  quadrantId: QuadrantId,
  activeCount: number,
): string | null {
  if (quadrantId !== 1 || activeCount <= Q1_OVERLOAD_THRESHOLD) return null;
  return `Q1 has ${activeCount} tasks — schedule, delegate, or delete some?`;
}

export function formatEst(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `est. ${minutes}m`;
  return `est. ${minutes / 60}h`;
}

/** Short human deadline like "today", "Fri" — red when today/overdue. */
export function formatDeadline(isoDate: string): {
  label: string;
  urgent: boolean;
} {
  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const due = new Date(`${isoDate}T00:00:00`);
  const diffDays = Math.round(
    (due.getTime() - todayStart.getTime()) / 86_400_000,
  );
  if (diffDays < 0) return { label: "overdue", urgent: true };
  if (diffDays === 0) return { label: "today", urgent: true };
  if (diffDays === 1) return { label: "tomorrow", urgent: false };
  return {
    label: due.toLocaleDateString(undefined, { weekday: "short" }),
    urgent: diffDays <= 3,
  };
}

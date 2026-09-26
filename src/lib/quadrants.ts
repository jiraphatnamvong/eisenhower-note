import type { QuadrantId } from "@/lib/data";

// Visual treatment per quadrant (root DESIGN.md). Class strings are literals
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
  /** Tinted fill for full-width timetable blocks: ink text on an opaque
   *  wash (mixed with the card color so hour lines never show through). */
  tint: string;
  /** D11: hollow/dashed style for blocks of archived tasks. */
  hollow: string;
  /** Designed empty-state hint shown when the quadrant has no tasks. */
  emptyHint: string;
  cardText?: string;
}

export const QUADRANTS: QuadrantStyle[] = [
  // Departure-board signals (2026-09 redesign): each quadrant owns one
  // token (--q1…--q4); the plate, count, ring, and calendar fill all
  // derive from it, so the color means the same thing on every page.
  {
    id: 1,
    label: "Do",
    hint: "urgent + important",
    container: "border-border bg-card",
    dot: "bg-q1",
    title: "text-q1",
    hintText: "text-muted-foreground",
    count: "bg-q1/15 text-q1",
    ring: "ring-q1",
    fill: "border-q1 bg-q1 text-white",
    tint: "border-q1/45 bg-[color-mix(in_oklab,var(--q1)_12%,var(--card))] text-foreground",
    hollow: "border-q1/60 text-q1",
    emptyHint: "Urgent + important. Breathe — nothing on fire.",
  },
  {
    id: 2,
    label: "Schedule",
    hint: "important, not urgent",
    container: "border-border bg-card",
    dot: "bg-q2",
    title: "text-q2",
    hintText: "text-muted-foreground",
    count: "bg-q2/15 text-q2",
    ring: "ring-q2",
    fill: "border-q2 bg-q2 text-white",
    tint: "border-q2/45 bg-[color-mix(in_oklab,var(--q2)_12%,var(--card))] text-foreground",
    hollow: "border-q2/60 text-q2",
    emptyHint: "Important, not urgent — drag tasks here to protect focus time.",
  },
  {
    id: 3,
    label: "Delegate",
    hint: "urgent, not important",
    container: "border-border bg-card",
    dot: "bg-q3",
    title: "text-q3",
    hintText: "text-muted-foreground",
    count: "bg-q3/15 text-q3",
    ring: "ring-q3",
    fill: "border-q3 bg-q3 text-white",
    tint: "border-q3/45 bg-[color-mix(in_oklab,var(--q3)_12%,var(--card))] text-foreground",
    hollow: "border-q3/60 text-q3",
    emptyHint: "Urgent but not yours? Park it here to delegate.",
  },
  {
    id: 4,
    label: "Delete",
    hint: "neither",
    container: "border-border bg-card",
    dot: "bg-q4",
    title: "text-q4",
    hintText: "text-muted-foreground",
    count: "bg-q4/15 text-q4",
    ring: "ring-q4",
    fill: "border-q4 bg-q4 text-white",
    tint: "border-q4/45 bg-[color-mix(in_oklab,var(--q4)_12%,var(--card))] text-foreground",
    hollow: "border-q4/60 text-q4",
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

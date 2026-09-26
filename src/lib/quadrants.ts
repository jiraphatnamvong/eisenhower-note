import type { QuadrantId } from "@/lib/data";

// Visual treatment per quadrant (root DESIGN.md). Class strings are literals
// so Tailwind picks them up in the build scan.

export interface QuadrantStyle {
  id: Exclude<QuadrantId, 0>;
  label: string;
  hint: string;
  /** Solid signal fill: numeral plates, month chips, hours-bar segments. */
  plate: string;
  /** Tinted fill for full-width timetable blocks: ink text on an opaque
   *  wash (mixed with the card color so hour lines never show through). */
  tint: string;
  /** D11: hollow/dashed style for blocks of archived tasks. */
  hollow: string;
  /** Designed empty-state hint shown when the quadrant has no tasks. */
  emptyHint: string;
}

export const QUADRANTS: QuadrantStyle[] = [
  // Departure-board signals (2026-09 redesign): each quadrant owns one
  // token (--q1…--q4); plates, tints, and hollow blocks all derive from it,
  // so the color means the same thing on every page.
  {
    id: 1,
    label: "Do",
    hint: "urgent + important",
    plate: "bg-q1",
    tint: "border-q1/45 bg-[color-mix(in_oklab,var(--q1)_12%,var(--card))] text-foreground",
    hollow: "border-q1/60 text-q1",
    emptyHint: "Urgent + important. Breathe — nothing on fire.",
  },
  {
    id: 2,
    label: "Schedule",
    hint: "important, not urgent",
    plate: "bg-q2",
    tint: "border-q2/45 bg-[color-mix(in_oklab,var(--q2)_12%,var(--card))] text-foreground",
    hollow: "border-q2/60 text-q2",
    emptyHint: "Important, not urgent — drag tasks here to protect focus time.",
  },
  {
    id: 3,
    label: "Delegate",
    hint: "urgent, not important",
    plate: "bg-q3",
    tint: "border-q3/45 bg-[color-mix(in_oklab,var(--q3)_12%,var(--card))] text-foreground",
    hollow: "border-q3/60 text-q3",
    emptyHint: "Urgent but not yours? Park it here to delegate.",
  },
  {
    id: 4,
    label: "Delete",
    hint: "neither",
    plate: "bg-q4",
    tint: "border-q4/45 bg-[color-mix(in_oklab,var(--q4)_12%,var(--card))] text-foreground",
    hollow: "border-q4/60 text-q4",
    emptyHint: "Neither urgent nor important. Deleting here is a win.",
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

// Ink weight carries importance: Do reads heaviest, Delete lightest.
export const TITLE_WEIGHT: Record<number, string> = {
  0: "font-medium",
  1: "font-semibold",
  2: "font-medium",
  3: "font-medium",
  4: "font-normal text-muted-foreground",
};

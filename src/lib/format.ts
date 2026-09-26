// Human-readable dates and durations shown across the app. Pure functions:
// no React, no data access — safe to unit test and reuse anywhere.

import { deadlineDate } from "@/lib/calendar";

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
  const diffDays = daysUntilDeadline(isoDate);
  if (diffDays < 0) return { label: "overdue", urgent: true };
  if (diffDays === 0) return { label: "today", urgent: true };
  if (diffDays === 1) return { label: "tomorrow", urgent: false };
  return {
    label: WEEKDAY.format(deadlineDate(isoDate)),
    urgent: diffDays <= 3,
  };
}

// One formatter, reused: toLocaleDateString builds a new one per call.
const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: "short" });

/** Whole days from today to the deadline: 0 today, 1 tomorrow, -2 two days late. */
export function daysUntilDeadline(
  isoDate: string,
  now: Date = new Date(),
): number {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round(
    (deadlineDate(isoDate).getTime() - todayStart.getTime()) / 86_400_000,
  );
}

/** Deadline remark for a task row: "Overdue" or "Due tomorrow" / "Due Fri". */
export function deadlineRemark(label: string): string {
  return label === "overdue" ? "Overdue" : `Due ${label}`;
}

/** Committed time as "45m", "2h", or "1h 30m". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${String(m).padStart(2, "0")}m`;
}

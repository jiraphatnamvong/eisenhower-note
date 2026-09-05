import { addDays, addWeeks, format, isWithinInterval } from "date-fns";

import type { Block, Task, TaskCompletion } from "@/lib/data";
import { expandBlocks } from "@/lib/calendar";

// FR-R1 / FR-R2: pure analytics. Everything derives from rows + a week
// boundary — no I/O, fully unit-testable.

export interface RoutineStat {
  task: Task;
  done: number;
  /** Expected check-offs this week: daily → 7, weekly → 1. */
  total: number;
}

export interface WeekAnalytics {
  /** Scheduled hours per quadrant (0 = inbox), from expanded blocks. */
  hoursPerQuadrant: number[];
  totalHours: number;
  /** FR-R2: % of scheduled hours in Q2. Null when nothing is scheduled. */
  q2Score: number | null;
  /** One-off tasks marked done during the week. */
  completedCount: number;
  /** Q4 tasks archived during the week — "delete is a win" (D11). */
  deletedWinCount: number;
  routineStats: RoutineStat[];
}

export function weekAnalytics(
  tasks: Task[],
  blocks: Block[],
  completions: TaskCompletion[],
  weekStart: Date,
): WeekAnalytics {
  const weekEnd = addDays(weekStart, 7);
  const inWeek = (iso: string) =>
    isWithinInterval(new Date(iso), { start: weekStart, end: weekEnd });

  const tasksById = new Map(tasks.map((t) => [t.id, t]));
  // D11/D12: terminated series stop projecting inside the expansion.
  const occurrences = expandBlocks(blocks, weekStart, weekEnd, tasksById);

  const hoursPerQuadrant = [0, 0, 0, 0, 0];
  for (const occ of occurrences) {
    const hours =
      (occ.occurrenceEnd.getTime() - occ.occurrenceStart.getTime()) / 3_600_000;
    const quadrant = tasksById.get(occ.task_id)?.quadrant ?? 0;
    hoursPerQuadrant[quadrant] += hours;
  }
  const totalHours = hoursPerQuadrant.reduce((a, b) => a + b, 0);
  const q2Score =
    totalHours > 0
      ? Math.round((hoursPerQuadrant[2] / totalHours) * 100)
      : null;

  const completedCount = tasks.filter(
    (t) => t.status === "done" && inWeek(t.updated_at),
  ).length;
  const deletedWinCount = tasks.filter(
    (t) => t.status === "archived" && t.quadrant === 4 && inWeek(t.updated_at),
  ).length;

  const routineStats: RoutineStat[] = tasks
    .filter((t) => t.type === "routine" && t.status !== "archived")
    .map((task) => ({
      task,
      done: completions.filter(
        (c) => c.task_id === task.id && inWeek(c.occurrence_date),
      ).length,
      total: task.repeats === "daily" ? 7 : 1,
    }));

  return {
    hoursPerQuadrant,
    totalHours,
    q2Score,
    completedCount,
    deletedWinCount,
    routineStats,
  };
}

/** Q2 Focus Score for the `weeks` weeks ending at `anchorWeekStart` (FR-R2). */
export function focusTrend(
  tasks: Task[],
  blocks: Block[],
  anchorWeekStart: Date,
  weeks = 8,
): { weekStart: Date; label: string; score: number | null }[] {
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = addWeeks(anchorWeekStart, -i);
    const { q2Score } = weekAnalytics(tasks, blocks, [], weekStart);
    out.push({
      weekStart,
      label: format(weekStart, "MMM d"),
      score: q2Score,
    });
  }
  return out;
}

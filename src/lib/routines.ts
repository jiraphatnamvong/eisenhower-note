import { format } from "date-fns";

import type { Task, TaskCompletion } from "@/lib/data";

// A routine is a task that repeats. It's ticked off per day (the
// task_completions log); "done" on a routine means it has ended. These
// helpers are the single source of truth.

export function isRoutine(task: Pick<Task, "repeats">): boolean {
  return task.repeats !== "none";
}

export function completionKey(taskId: string, date: Date): string {
  return `${taskId}:${format(date, "yyyy-MM-dd")}`;
}

/** Fast lookup set of `${taskId}:${yyyy-MM-dd}` keys. */
export function completionSet(completions: TaskCompletion[]): Set<string> {
  return new Set(completions.map((c) => `${c.task_id}:${c.occurrence_date}`));
}

/** Is this routine checked off for the given day? */
export function isCompletedOn(
  completions: Set<string>,
  taskId: string,
  date: Date,
): boolean {
  return completions.has(completionKey(taskId, date));
}

/**
 * A routine is "open" whenever today has no completion row — completing
 * today never carries into tomorrow (the task reopens overnight).
 */
export function routineDoneToday(
  task: Task,
  completions: Set<string>,
  today: Date,
): boolean {
  return isRoutine(task) && isCompletedOn(completions, task.id, today);
}

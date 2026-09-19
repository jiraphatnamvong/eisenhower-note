import type { Task } from "./data";
import { isRoutine } from "./routines";

/**
 * FR-M4 triage queue: active inbox one-off tasks, oldest first. Routines are
 * recurring commitments, not decisions — they never enter triage. Triage
 * always shows `triageQueue(tasks)[0]`; assigning a quadrant removes it from
 * the queue.
 */
export function triageQueue(tasks: Task[]): Task[] {
  return tasks
    .filter(
      (t) =>
        !isRoutine(t) &&
        t.quadrant === 0 &&
        (t.status === "open" || t.status === "in_progress"),
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

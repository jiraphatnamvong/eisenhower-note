import type { Task } from "./data";

/**
 * FR-M4 triage queue: active inbox tasks, oldest first. Triage always shows
 * `triageQueue(tasks)[0]`; assigning a quadrant removes it from the queue.
 */
export function triageQueue(tasks: Task[]): Task[] {
  return tasks
    .filter(
      (t) =>
        t.quadrant === 0 && (t.status === "open" || t.status === "in_progress"),
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

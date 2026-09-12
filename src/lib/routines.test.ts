import { describe, expect, it } from "vitest";

import type { Task, TaskCompletion } from "./data";
import {
  completionKey,
  completionSet,
  isCompletedOn,
  isRoutine,
  routineDoneToday,
} from "./routines";

function task(partial: Partial<Task>): Task {
  return {
    id: "t1",
    user_id: "u1",
    title: "Take medicine",
    notes_md: null,
    quadrant: 1,
    status: "open",
    deadline: null,
    est_minutes: null,
    type: "routine",
    repeats: "daily",
    position: 0,
    created_at: "2026-09-01T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

function completion(taskId: string, date: string): TaskCompletion {
  return {
    id: `c-${taskId}-${date}`,
    task_id: taskId,
    user_id: "u1",
    occurrence_date: date,
    created_at: `${date}T08:00:00Z`,
  };
}

describe("routines (D12)", () => {
  it("isRoutine is driven by the explicit type column", () => {
    expect(isRoutine(task({}))).toBe(true);
    expect(isRoutine(task({ type: "task", repeats: "none" }))).toBe(false);
  });

  it("a completion row checks off that day only", () => {
    const set = completionSet([completion("t1", "2026-09-05")]);
    expect(isCompletedOn(set, "t1", new Date("2026-09-05T12:00:00"))).toBe(
      true,
    );
    // Tomorrow the routine is open again — derived, not stored.
    expect(isCompletedOn(set, "t1", new Date("2026-09-06T00:00:00"))).toBe(
      false,
    );
  });

  it("routineDoneToday: done today, open tomorrow", () => {
    const t = task({});
    const today = new Date("2026-09-05T09:00:00");
    const done = completionSet([completion("t1", "2026-09-05")]);
    expect(routineDoneToday(t, done, today)).toBe(true);
    expect(routineDoneToday(t, done, new Date("2026-09-06T09:00:00"))).toBe(
      false,
    );
  });

  it("plain tasks are never 'done today'", () => {
    const t = task({ type: "task", repeats: "none" });
    const set = completionSet([completion("t1", "2026-09-05")]);
    expect(routineDoneToday(t, set, new Date("2026-09-05T09:00:00"))).toBe(
      false,
    );
  });

  it("completionKey is stable yyyy-mm-dd", () => {
    expect(completionKey("t1", new Date("2026-09-05T23:59:00"))).toBe(
      "t1:2026-09-05",
    );
  });
});

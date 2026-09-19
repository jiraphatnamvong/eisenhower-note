import { describe, expect, it } from "vitest";

import type { Task } from "./data";
import { triageQueue } from "./triage";

function task(partial: Partial<Task>): Task {
  return {
    id: "t",
    user_id: "u1",
    title: "task",
    notes_md: null,
    quadrant: 0,
    status: "open",
    deadline: null,
    est_minutes: null,
    type: "task",
    repeats: "none",
    position: 0,
    created_at: "2026-09-05T10:00:00Z",
    updated_at: "2026-09-05T10:00:00Z",
    ...partial,
  };
}

describe("triageQueue (FR-M4)", () => {
  it("keeps only active inbox tasks", () => {
    const tasks = [
      task({ id: "a" }),
      task({ id: "b", quadrant: 2 }),
      task({ id: "c", status: "done" }),
      task({ id: "d", status: "in_progress" }),
      task({ id: "e", status: "archived" }),
    ];
    expect(triageQueue(tasks).map((t) => t.id)).toEqual(["a", "d"]);
  });

  it("excludes routines — triage only contains tasks", () => {
    const tasks = [
      task({ id: "a" }),
      task({ id: "r", type: "routine", repeats: "daily" }),
    ];
    expect(triageQueue(tasks).map((t) => t.id)).toEqual(["a"]);
  });

  it("orders oldest first", () => {
    const tasks = [
      task({ id: "new", created_at: "2026-09-05T12:00:00Z" }),
      task({ id: "old", created_at: "2026-09-05T08:00:00Z" }),
    ];
    expect(triageQueue(tasks)[0].id).toBe("old");
  });

  it("is empty when the inbox is triaged (drives the completion state)", () => {
    expect(triageQueue([task({ quadrant: 1 })])).toEqual([]);
  });
});

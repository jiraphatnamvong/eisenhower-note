import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/data";

import { applyTaskPatch } from "./use-tasks";

const base: Task = {
  id: "t1",
  user_id: "u1",
  title: "Renew passport",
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
};

describe("applyTaskPatch (optimistic cache updates)", () => {
  it("reassigns the quadrant of the matching task only", () => {
    const other = { ...base, id: "t2", title: "Other" };
    const next = applyTaskPatch([base, other], "t1", { quadrant: 2 });
    expect(next?.[0].quadrant).toBe(2);
    expect(next?.[1].quadrant).toBe(0);
  });

  it("does not mutate the original array (rollback safety)", () => {
    const tasks = [base];
    applyTaskPatch(tasks, "t1", { status: "done" });
    expect(tasks[0].status).toBe("open");
  });

  it("returns undefined for an empty cache", () => {
    expect(applyTaskPatch(undefined, "t1", { quadrant: 1 })).toBeUndefined();
  });
});

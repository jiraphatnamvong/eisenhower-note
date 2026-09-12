import { describe, expect, it } from "vitest";

import type { Block, Task, TaskCompletion } from "@/lib/data";

import { focusTrend, weekAnalytics } from "./review";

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
    created_at: "2026-09-01T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

function block(partial: Partial<Block>): Block {
  return {
    id: "b",
    task_id: "t",
    user_id: "u1",
    start_at: "2026-09-07T09:00:00", // Monday
    end_at: "2026-09-07T10:00:00",
    recurrence: "none",
    created_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

function completion(taskId: string, date: string): TaskCompletion {
  return {
    id: `c-${date}`,
    task_id: taskId,
    user_id: "u1",
    occurrence_date: date,
    created_at: `${date}T08:00:00Z`,
  };
}

const WEEK = new Date("2026-09-07T00:00:00"); // Mon Sep 7 – Sun Sep 13

describe("weekAnalytics (FR-R1)", () => {
  it("sums hours per quadrant from one-off blocks", () => {
    const tasks = [
      task({ id: "q1", quadrant: 1 }),
      task({ id: "q2", quadrant: 2 }),
    ];
    const blocks = [
      block({ id: "b1", task_id: "q1" }), // 1h
      block({
        id: "b2",
        task_id: "q2",
        start_at: "2026-09-08T14:00:00",
        end_at: "2026-09-08T16:30:00", // 2.5h
      }),
    ];
    const a = weekAnalytics(tasks, blocks, [], WEEK);
    expect(a.hoursPerQuadrant[1]).toBe(1);
    expect(a.hoursPerQuadrant[2]).toBe(2.5);
    expect(a.totalHours).toBe(3.5);
  });

  it("expands recurring blocks into per-week occurrences", () => {
    const tasks = [task({ id: "t", quadrant: 2 })];
    const blocks = [block({ recurrence: "daily" })]; // 1h × 7 days
    const a = weekAnalytics(tasks, blocks, [], WEEK);
    expect(a.hoursPerQuadrant[2]).toBe(7);
  });

  it("stops recurring projection at the archive moment (D11/D12)", () => {
    const tasks = [
      task({
        id: "t",
        quadrant: 2,
        status: "archived",
        updated_at: "2026-09-09T06:00:00",
      }),
    ];
    const blocks = [block({ recurrence: "daily" })]; // Mon,Tue project
    const a = weekAnalytics(tasks, blocks, [], WEEK);
    expect(a.hoursPerQuadrant[2]).toBe(2);
  });

  it("counts done tasks and Q4 archive wins separately", () => {
    const tasks = [
      task({ id: "a", status: "done", updated_at: "2026-09-08T10:00:00" }),
      task({
        id: "b",
        status: "archived",
        quadrant: 4,
        updated_at: "2026-09-09T10:00:00",
      }),
      task({
        id: "c",
        status: "archived",
        quadrant: 2, // archived but not Q4 → not a "win"
        updated_at: "2026-09-09T10:00:00",
      }),
      task({ id: "d", status: "done", updated_at: "2026-08-01T10:00:00" }), // other week
    ];
    const a = weekAnalytics(tasks, [], [], WEEK);
    expect(a.completedCount).toBe(1);
    expect(a.deletedWinCount).toBe(1);
  });

  it("computes routine check-offs per week (D12)", () => {
    const tasks = [
      task({ id: "r1", type: "routine", repeats: "daily" }),
      task({ id: "r2", type: "routine", repeats: "weekly" }),
    ];
    const completions = [
      completion("r1", "2026-09-07"),
      completion("r1", "2026-09-08"),
      completion("r1", "2026-09-11"),
      completion("r1", "2026-08-30"), // previous week
      completion("r2", "2026-09-09"),
    ];
    const a = weekAnalytics(tasks, [], completions, WEEK);
    expect(a.routineStats).toEqual([
      { task: expect.objectContaining({ id: "r1" }), done: 3, total: 7 },
      { task: expect.objectContaining({ id: "r2" }), done: 1, total: 1 },
    ]);
  });

  it("archived routines drop out of the routine list", () => {
    const tasks = [
      task({ id: "r1", type: "routine", repeats: "daily", status: "archived" }),
    ];
    expect(weekAnalytics(tasks, [], [], WEEK).routineStats).toEqual([]);
  });
});

describe("Q2 Focus Score (FR-R2)", () => {
  it("is the % of scheduled hours in Q2", () => {
    const tasks = [
      task({ id: "q1", quadrant: 1 }),
      task({ id: "q2", quadrant: 2 }),
    ];
    const blocks = [
      block({ id: "b1", task_id: "q1" }),
      block({
        id: "b2",
        task_id: "q2",
        start_at: "2026-09-08T09:00:00",
        end_at: "2026-09-08T12:00:00",
      }),
    ];
    expect(weekAnalytics(tasks, blocks, [], WEEK).q2Score).toBe(75);
  });

  it("is null when nothing is scheduled", () => {
    expect(weekAnalytics([], [], [], WEEK).q2Score).toBeNull();
  });

  it("focusTrend returns 8 weeks ending at the anchor", () => {
    const trend = focusTrend([], [], WEEK);
    expect(trend).toHaveLength(8);
    expect(trend[7].weekStart).toEqual(WEEK);
    expect(trend.every((t) => t.score === null)).toBe(true);
  });
});

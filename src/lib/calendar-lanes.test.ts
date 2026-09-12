import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/data";

import {
  blockDisplayState,
  expandBlocks,
  layoutLanes,
  type ExpandedBlock,
} from "./calendar";

function expanded(
  id: string,
  start: string,
  end: string,
  extra: Partial<ExpandedBlock> = {},
): ExpandedBlock {
  return {
    id,
    task_id: `task-${id}`,
    user_id: "u1",
    start_at: start,
    end_at: end,
    recurrence: "none",
    created_at: start,
    occurrenceStart: new Date(start),
    occurrenceEnd: new Date(end),
    recurring: false,
    ...extra,
  };
}

describe("layoutLanes (D10)", () => {
  it("non-overlapping blocks each get the full width", () => {
    const out = layoutLanes([
      expanded("a", "2026-09-07T09:00:00", "2026-09-07T10:00:00"),
      expanded("b", "2026-09-07T10:00:00", "2026-09-07T11:00:00"),
    ]);
    expect(out).toHaveLength(2);
    expect(out.every((l) => l.lane === 0 && l.lanes === 1)).toBe(true);
  });

  it("a chain of partial overlaps shares lanes", () => {
    // 9–10, 9:30–10:30, 10–11 → lanes: a=0, b=1, c=0 (a ended before c)
    const out = layoutLanes([
      expanded("a", "2026-09-07T09:00:00", "2026-09-07T10:00:00"),
      expanded("b", "2026-09-07T09:30:00", "2026-09-07T10:30:00"),
      expanded("c", "2026-09-07T10:00:00", "2026-09-07T11:00:00"),
    ]);
    const byId = Object.fromEntries(out.map((l) => [l.block.id, l]));
    expect(byId.a).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.b).toMatchObject({ lane: 1, lanes: 2 });
    expect(byId.c).toMatchObject({ lane: 0, lanes: 2 });
  });

  it("a full cluster of mutually overlapping blocks needs one lane each", () => {
    const out = layoutLanes([
      expanded("a", "2026-09-07T09:00:00", "2026-09-07T11:00:00"),
      expanded("b", "2026-09-07T09:00:00", "2026-09-07T11:00:00"),
      expanded("c", "2026-09-07T09:00:00", "2026-09-07T11:00:00"),
    ]);
    expect(out.map((l) => l.lane).sort()).toEqual([0, 1, 2]);
    expect(out.every((l) => l.lanes === 3)).toBe(true);
  });

  it("containment: a long block spanning short ones forces lanes for all", () => {
    const out = layoutLanes([
      expanded("long", "2026-09-07T09:00:00", "2026-09-07T12:00:00"),
      expanded("s1", "2026-09-07T09:30:00", "2026-09-07T10:00:00"),
      expanded("s2", "2026-09-07T10:00:00", "2026-09-07T10:30:00"),
    ]);
    const byId = Object.fromEntries(out.map((l) => [l.block.id, l]));
    expect(byId.long).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.s1).toMatchObject({ lane: 1, lanes: 2 });
    expect(byId.s2).toMatchObject({ lane: 1, lanes: 2 }); // reuses freed lane
  });

  it("separate clusters in one day are independent", () => {
    const out = layoutLanes([
      expanded("a", "2026-09-07T09:00:00", "2026-09-07T10:00:00"),
      expanded("b", "2026-09-07T09:00:00", "2026-09-07T10:00:00"),
      expanded("c", "2026-09-07T14:00:00", "2026-09-07T15:00:00"),
    ]);
    const byId = Object.fromEntries(out.map((l) => [l.block.id, l]));
    expect(byId.a.lanes).toBe(2);
    expect(byId.b.lanes).toBe(2);
    expect(byId.c).toMatchObject({ lane: 0, lanes: 1 });
  });

  it("returns an empty array for no blocks", () => {
    expect(layoutLanes([])).toEqual([]);
  });
});

function task(partial: Partial<Task>): Task {
  return {
    id: "t1",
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

function rawBlock(partial: Partial<ExpandedBlock>) {
  return {
    id: "b1",
    task_id: "t1",
    user_id: "u1",
    start_at: "2026-09-07T07:00:00",
    end_at: "2026-09-07T07:30:00",
    recurrence: "daily" as const,
    created_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

describe("expandBlocks recurrence termination (D11/D12)", () => {
  const rangeStart = new Date("2026-09-07T00:00:00");
  const rangeEnd = new Date("2026-09-14T00:00:00");

  it("stops projecting occurrences after the archive moment", () => {
    const archived = task({
      status: "archived",
      updated_at: "2026-09-10T06:00:00", // archived Thursday 06:00
    });
    const tasksById = new Map([["t1", archived]]);
    const out = expandBlocks([rawBlock({})], rangeStart, rangeEnd, tasksById);
    // Mon, Tue, Wed render; Thu's 07:00 occurrence is after the archive moment.
    expect(out.map((o) => o.occurrenceStart.getDate())).toEqual([7, 8, 9]);
  });

  it("stops projecting for done tasks too", () => {
    const done = task({ status: "done", updated_at: "2026-09-08T00:00:00" });
    const out = expandBlocks(
      [rawBlock({})],
      rangeStart,
      rangeEnd,
      new Map([["t1", done]]),
    );
    expect(out).toHaveLength(1); // Monday only
  });

  it("does not affect one-off blocks of done tasks", () => {
    const done = task({ status: "done", updated_at: "2026-09-01T00:00:00" });
    const oneOff = rawBlock({
      recurrence: "none",
      start_at: "2026-09-11T09:00:00",
      end_at: "2026-09-11T10:00:00",
    });
    const out = expandBlocks(
      [oneOff],
      rangeStart,
      rangeEnd,
      new Map([["t1", done]]),
    );
    expect(out).toHaveLength(1); // future block still renders (D11)
  });

  it("open tasks project the full range regardless of updated_at", () => {
    const open = task({ updated_at: "2026-09-01T00:00:00" });
    const out = expandBlocks(
      [rawBlock({})],
      rangeStart,
      rangeEnd,
      new Map([["t1", open]]),
    );
    expect(out).toHaveLength(7);
  });
});

describe("blockDisplayState (D11/D12)", () => {
  it("archived wins over everything", () => {
    expect(blockDisplayState(task({ status: "archived" }), true)).toBe(
      "archived",
    );
  });

  it("done task → muted style", () => {
    expect(blockDisplayState(task({ status: "done" }), false)).toBe("done");
  });

  it("completed routine occurrence → muted style even while open", () => {
    expect(blockDisplayState(task({ status: "open" }), true)).toBe("done");
  });

  it("open + uncompleted → active", () => {
    expect(blockDisplayState(task({ status: "open" }), false)).toBe("active");
  });
});

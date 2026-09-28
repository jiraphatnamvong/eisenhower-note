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
    repeat_until: null,
    created_at: start,
    updated_at: start,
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
    repeat_until: null,
    created_at: "2026-09-01T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

describe("expandBlocks: where a series stops", () => {
  const rangeStart = new Date("2026-09-07T00:00:00");
  const rangeEnd = new Date("2026-09-14T00:00:00");

  it("stops at repeat_until", () => {
    const out = expandBlocks(
      [rawBlock({ repeat_until: "2026-09-10T06:00:00" })], // Thursday 06:00
      rangeStart,
      rangeEnd,
    );
    // Mon, Tue, Wed render; Thu's 07:00 occurrence is after the end.
    expect(out.map((o) => o.occurrenceStart.getDate())).toEqual([7, 8, 9]);
  });

  it("repeats forever without repeat_until", () => {
    const out = expandBlocks([rawBlock({})], rangeStart, rangeEnd);
    expect(out).toHaveLength(7);
  });

  it("shows nothing when the series ended before it started", () => {
    const out = expandBlocks(
      [rawBlock({ repeat_until: "2026-09-07T06:00:00" })],
      rangeStart,
      rangeEnd,
    );
    expect(out).toHaveLength(0);
  });

  it("ignores repeat_until on one-off blocks", () => {
    const oneOff = rawBlock({
      recurrence: "none",
      start_at: "2026-09-11T09:00:00",
      end_at: "2026-09-11T10:00:00",
      repeat_until: "2026-09-01T00:00:00",
    });
    expect(expandBlocks([oneOff], rangeStart, rangeEnd)).toHaveLength(1);
  });

  it("doesn't depend on when the task was last edited", () => {
    // Regression: the end used to be the task's updated_at, so editing a
    // done task brought old occurrences back. Only the block decides now.
    const ended = rawBlock({ repeat_until: "2026-09-08T06:00:00" });
    expect(expandBlocks([ended], rangeStart, rangeEnd)).toHaveLength(1);
  });
});

describe("blockDisplayState", () => {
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

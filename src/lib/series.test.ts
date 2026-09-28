import { describe, expect, it } from "vitest";

import type { Block } from "@/lib/data";

import {
  blockDurationMinutes,
  endedSeries,
  futureBlocks,
  resumeStart,
} from "./series";

function block(partial: Partial<Block>): Block {
  return {
    id: "b1",
    task_id: "t1",
    user_id: "u1",
    start_at: "2026-09-07T07:00:00", // Monday 07:00 local
    end_at: "2026-09-07T07:30:00",
    recurrence: "daily",
    repeat_until: null,
    created_at: "2026-09-01T08:00:00",
    updated_at: "2026-09-01T08:00:00",
    ...partial,
  };
}

const NOW = new Date("2026-09-24T10:00:00"); // Thursday 10:00 local

describe("futureBlocks", () => {
  it("keeps only blocks that haven't started, one-off or series", () => {
    const out = futureBlocks(
      [
        block({ id: "past-series" }),
        block({ id: "future-series", start_at: "2026-09-30T07:00:00" }),
        block({
          id: "future-one-off",
          recurrence: "none",
          start_at: "2026-09-25T09:00:00",
        }),
        block({
          id: "past-one-off",
          recurrence: "none",
          start_at: "2026-09-23T09:00:00",
        }),
      ],
      NOW,
    );
    expect(out.map((b) => b.id)).toEqual(["future-series", "future-one-off"]);
  });
});

describe("endedSeries", () => {
  it("finds series whose end has passed", () => {
    const out = endedSeries([
      block({ id: "ended", repeat_until: "2026-09-20T00:00:00" }),
      block({ id: "open-ended" }),
      block({
        id: "one-off",
        recurrence: "none",
        repeat_until: "2026-09-20T00:00:00",
      }),
    ]);
    expect(out.map((b) => b.id)).toEqual(["ended"]);
  });

  it("offers only the series ended most recently, not ones already resumed", () => {
    const out = endedSeries([
      // Ended, then resumed as "second", which ended in turn.
      block({ id: "first", repeat_until: "2026-09-10T00:00:00" }),
      block({
        id: "second",
        start_at: "2026-09-11T07:00:00",
        repeat_until: "2026-09-20T12:00:00",
      }),
      block({
        id: "second-weekly",
        recurrence: "weekly",
        repeat_until: "2026-09-20T12:00:00",
      }),
    ]);
    expect(out.map((b) => b.id)).toEqual(["second", "second-weekly"]);
  });

  it("is empty when nothing has ended", () => {
    expect(endedSeries([block({})])).toEqual([]);
  });

  it("offers a series that ended moments ago by the database's clock", () => {
    // Regression: comparing with the device clock hid the offer when the
    // phone ran a few seconds behind the database.
    const justEnded = block({ repeat_until: "2999-01-01T00:00:00" });
    expect(endedSeries([justEnded])).toEqual([justEnded]);
  });
});

describe("resumeStart", () => {
  it("daily: tomorrow at the same time when today's slot has passed", () => {
    expect(resumeStart(block({}), NOW)).toEqual(
      new Date("2026-09-25T07:00:00"),
    );
  });

  it("daily: today when the slot is still ahead", () => {
    expect(
      resumeStart(block({ start_at: "2026-09-07T18:30:00" }), NOW),
    ).toEqual(new Date("2026-09-24T18:30:00"));
  });

  it("weekly: the next same weekday at the same time", () => {
    // Series on Mondays 07:00; now is Thursday → next Monday.
    expect(resumeStart(block({ recurrence: "weekly" }), NOW)).toEqual(
      new Date("2026-09-28T07:00:00"),
    );
  });

  it("weekly: a week later when today is the day but the time has passed", () => {
    const thursday = block({
      recurrence: "weekly",
      start_at: "2026-09-10T08:00:00", // a Thursday
    });
    expect(resumeStart(thursday, NOW)).toEqual(new Date("2026-10-01T08:00:00"));
  });
});

describe("blockDurationMinutes", () => {
  it("measures a block", () => {
    expect(blockDurationMinutes(block({}))).toBe(30);
  });
});

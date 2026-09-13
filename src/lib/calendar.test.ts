import { describe, expect, it } from "vitest";

import type { Block } from "@/lib/data";

import {
  blockGeometry,
  blockTimeRange,
  expandBlocks,
  resizedEnd,
  scheduledLabel,
  snapToInterval,
  PX_PER_HOUR,
} from "./calendar";

function block(partial: Partial<Block>): Block {
  return {
    id: "b1",
    task_id: "t1",
    user_id: "u1",
    start_at: "2026-09-07T09:00:00", // Monday
    end_at: "2026-09-07T10:00:00",
    recurrence: "none",
    created_at: "2026-09-07T08:00:00",
    ...partial,
  };
}

describe("snapToInterval", () => {
  it("rounds to the nearest 30 minutes", () => {
    expect(snapToInterval(new Date("2026-09-07T10:07:00")).getMinutes()).toBe(
      0,
    );
    expect(snapToInterval(new Date("2026-09-07T10:20:00")).getMinutes()).toBe(
      30,
    );
    expect(snapToInterval(new Date("2026-09-07T10:45:00")).getHours()).toBe(11);
  });
});

describe("blockGeometry", () => {
  it("positions a block below the axis start (0:00) proportionally", () => {
    // 9:30–10:30 → 9.5h below axis start, 1h tall.
    const { top, height } = blockGeometry(
      new Date("2026-09-07T09:30:00"),
      new Date("2026-09-07T10:30:00"),
    );
    expect(top).toBe(9.5 * PX_PER_HOUR);
    expect(height).toBe(PX_PER_HOUR);
  });

  it("renders a block ending at midnight through to the axis end", () => {
    const { top, height } = blockGeometry(
      new Date("2026-09-07T23:00:00"),
      new Date("2026-09-08T00:00:00"),
    );
    expect(top).toBe(23 * PX_PER_HOUR);
    expect(height).toBe(PX_PER_HOUR);
  });

  it("clamps blocks ending past midnight into the axis", () => {
    const { top, height } = blockGeometry(
      new Date("2026-09-07T23:30:00"),
      new Date("2026-09-08T00:30:00"),
    );
    expect(top).toBe(23.5 * PX_PER_HOUR);
    expect(height).toBe(PX_PER_HOUR / 2);
  });

  it("enforces a minimum visible height of 30 minutes", () => {
    const { height } = blockGeometry(
      new Date("2026-09-07T09:00:00"),
      new Date("2026-09-07T09:05:00"),
    );
    expect(height).toBe(PX_PER_HOUR / 2);
  });
});

describe("resizedEnd", () => {
  const start = new Date("2026-09-07T09:00:00");
  const end = new Date("2026-09-07T10:00:00");

  it("snaps the drag distance to 30-minute steps", () => {
    // +56px = +1h
    expect(resizedEnd(start, end, 56).getHours()).toBe(11);
    // +20px ≈ +21min → snaps to +30min
    expect(resizedEnd(start, end, 20).getMinutes()).toBe(30);
  });

  it("never shrinks below 30 minutes", () => {
    const result = resizedEnd(start, end, -999);
    expect(result.getTime()).toBe(start.getTime() + 30 * 60_000);
  });
});

describe("expandBlocks", () => {
  const rangeStart = new Date("2026-09-07T00:00:00"); // Mon
  const rangeEnd = new Date("2026-09-14T00:00:00"); // next Mon

  it("passes through non-recurring blocks in range", () => {
    const out = expandBlocks([block({})], rangeStart, rangeEnd);
    expect(out).toHaveLength(1);
    expect(out[0].recurring).toBe(false);
  });

  it("drops non-recurring blocks outside the range", () => {
    const out = expandBlocks(
      [
        block({
          start_at: "2026-09-20T09:00:00",
          end_at: "2026-09-20T10:00:00",
        }),
      ],
      rangeStart,
      rangeEnd,
    );
    expect(out).toHaveLength(0);
  });

  it("expands a daily block to one occurrence per day (FR-C5)", () => {
    const out = expandBlocks(
      [block({ recurrence: "daily" })],
      rangeStart,
      rangeEnd,
    );
    expect(out).toHaveLength(7);
    expect(out[0].occurrenceStart.getDay()).toBe(1); // starts Monday
    expect(out.every((o) => o.recurring)).toBe(true);
  });

  it("expands a weekly block to the same weekday each week", () => {
    const out = expandBlocks(
      [block({ recurrence: "weekly" })],
      rangeStart,
      new Date("2026-09-28T00:00:00"), // 3 weeks
    );
    expect(out).toHaveLength(3);
    expect(out.map((o) => o.occurrenceStart.getDate())).toEqual([7, 14, 21]);
  });

  it("starts expanding a daily block that began before the range", () => {
    const out = expandBlocks(
      [
        block({
          recurrence: "daily",
          start_at: "2026-09-01T09:00:00",
          end_at: "2026-09-01T09:30:00",
        }),
      ],
      rangeStart,
      rangeEnd,
    );
    expect(out).toHaveLength(7);
    expect(out[0].occurrenceStart.getDate()).toBe(7);
  });

  it("preserves the block duration on occurrences", () => {
    const out = expandBlocks(
      [block({ recurrence: "daily" })],
      rangeStart,
      rangeEnd,
    );
    expect(
      out[0].occurrenceEnd.getTime() - out[0].occurrenceStart.getTime(),
    ).toBe(60 * 60_000);
  });
});

describe("scheduledLabel", () => {
  it("returns the next slot's day and time", () => {
    const label = scheduledLabel(
      "t1",
      [block({})],
      new Date("2026-09-07T00:00:00"),
      new Date("2026-09-07T08:00:00"), // Monday morning
    );
    expect(label).toBe("Mon 9:00");
  });

  it("is null when the task has no blocks", () => {
    expect(
      scheduledLabel("other", [block({})], new Date("2026-09-07T00:00:00")),
    ).toBeNull();
  });

  it("sees recurring occurrences later in the week", () => {
    const label = scheduledLabel(
      "t1",
      [block({ recurrence: "daily" })],
      new Date("2026-09-07T00:00:00"),
      new Date("2026-09-09T08:00:00"), // Wednesday
    );
    expect(label).toBe("Wed 9:00");
  });

  it("rolls a weekly series to next week once this week's slot has passed", () => {
    // Weekly block on Saturday; today is Sunday — the badge must show the
    // upcoming Saturday, not yesterday's occurrence.
    const label = scheduledLabel(
      "t1",
      [
        block({
          recurrence: "weekly",
          start_at: "2026-09-12T09:00:00", // Saturday
          end_at: "2026-09-12T10:00:00",
        }),
      ],
      new Date("2026-09-07T00:00:00"), // current week (Mon)
      new Date("2026-09-13T08:00:00"), // Sunday
    );
    expect(label).toBe("Sat 9:00");
  });

  it("still shows a past one-off block from this week", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({
          start_at: "2026-09-08T09:00:00", // Tuesday, already past
          end_at: "2026-09-08T10:00:00",
        }),
      ],
      new Date("2026-09-07T00:00:00"),
      new Date("2026-09-13T08:00:00"), // Sunday
    );
    expect(label).toBe("Tue 9:00");
  });
});

describe("blockTimeRange", () => {
  it("formats zero-padded times", () => {
    expect(
      blockTimeRange(
        new Date("2026-09-07T09:00:00"),
        new Date("2026-09-07T10:30:00"),
      ),
    ).toBe("9:00–10:30");
  });
});

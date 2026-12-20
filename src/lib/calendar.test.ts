import { describe, expect, it } from "vitest";

import type { Block } from "@/lib/data";

import {
  blockGeometry,
  blockTimeRange,
  defaultScheduleSlot,
  expandBlocks,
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
    repeat_until: null,
    created_at: "2026-09-07T08:00:00",
    updated_at: "2026-09-07T08:00:00",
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

  it("expands a daily block to one occurrence per day", () => {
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
    expect(label?.label).toBe("Mon 9:00");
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
    expect(label?.label).toBe("Wed 9:00");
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
    expect(label?.label).toBe("Sat 9:00");
  });

  it("shows a past one-off from this week as missed", () => {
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
    expect(label).toEqual({ label: "Tue 9:00", missed: true });
  });

  const MON = new Date("2026-09-07T00:00:00");

  it("marks a slot missed the moment it ends, even earlier today", () => {
    const slot = {
      start_at: "2026-09-08T09:00:00",
      end_at: "2026-09-08T10:00:00",
    };
    const tue = (time: string) => new Date(`2026-09-08T${time}`);
    expect(scheduledLabel("t1", [block(slot)], MON, tue("09:30:00"))).toEqual({
      label: "Tue 9:00",
      missed: false,
    });
    expect(scheduledLabel("t1", [block(slot)], MON, tue("10:00:00"))).toEqual({
      label: "Tue 9:00",
      missed: true,
    });
  });

  it("prefers any upcoming slot over a missed one", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({ id: "missed" }), // Monday 9:00, over
        block({
          id: "next",
          start_at: "2026-09-10T14:00:00",
          end_at: "2026-09-10T15:00:00",
        }),
      ],
      MON,
      new Date("2026-09-08T08:00:00"),
    );
    expect(label).toEqual({ label: "Thu 14:00", missed: false });
  });

  it("shows the latest missed slot when several were missed", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({ id: "mon" }),
        block({
          id: "tue",
          start_at: "2026-09-08T16:00:00",
          end_at: "2026-09-08T17:00:00",
        }),
      ],
      MON,
      new Date("2026-09-09T08:00:00"),
    );
    expect(label).toEqual({ label: "Tue 16:00", missed: true });
  });

  it("forgets a missed slot from an earlier week", () => {
    expect(
      scheduledLabel(
        "t1",
        [block({})],
        new Date("2026-09-14T00:00:00"),
        new Date("2026-09-15T08:00:00"),
      ),
    ).toBeNull();
  });

  it("shows a slot booked only for later weeks, with its date", () => {
    // Regression: only this week's one-off blocks used to count, so a task
    // booked for next week looked unscheduled.
    const label = scheduledLabel(
      "t1",
      [
        block({
          start_at: "2026-09-15T09:00:00",
          end_at: "2026-09-15T10:00:00",
        }),
      ],
      MON,
      new Date("2026-09-07T08:00:00"),
    );
    expect(label?.label).toBe("Sep 15 9:00");
  });

  it("uses the weekday for anything in the next 6 days, even next week", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({
          start_at: "2026-09-14T09:00:00",
          end_at: "2026-09-14T10:00:00",
        }),
      ],
      MON,
      new Date("2026-09-12T08:00:00"), // Saturday
    );
    expect(label?.label).toBe("Mon 9:00");
  });

  it("picks the earliest upcoming slot among several", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({ id: "later", start_at: "2026-09-30T09:00:00" }),
        block({
          id: "weekly",
          recurrence: "weekly",
          start_at: "2026-08-06T14:30:00", // a Thursday
          end_at: "2026-08-06T15:00:00",
        }),
      ],
      MON,
      new Date("2026-09-08T08:00:00"), // Tuesday
    );
    expect(label?.label).toBe("Thu 14:30");
  });

  it("shows a series that hasn't started yet at its first date", () => {
    const label = scheduledLabel(
      "t1",
      [block({ recurrence: "daily", start_at: "2026-10-01T07:00:00" })],
      MON,
      new Date("2026-09-07T08:00:00"),
    );
    expect(label?.label).toBe("Oct 1 7:00");
  });

  it("forgets a series that has ended", () => {
    const label = scheduledLabel(
      "t1",
      [
        block({
          recurrence: "daily",
          start_at: "2026-08-01T07:00:00",
          repeat_until: "2026-09-01T00:00:00",
        }),
      ],
      MON,
      new Date("2026-09-07T08:00:00"),
    );
    expect(label).toBeNull();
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

describe("defaultScheduleSlot", () => {
  const at = (iso: string) => new Date(iso);
  const hm = (d: Date) =>
    `${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  it("suggests the next half hour, lasting the estimate", () => {
    const { start, end } = defaultScheduleSlot(at("2026-09-28T10:07:00"), 90);
    expect([hm(start), hm(end)]).toEqual(["28 10:30", "28 12:00"]);
  });

  it("keeps a time that's already on the half hour, and defaults to an hour", () => {
    const { start, end } = defaultScheduleSlot(at("2026-09-28T10:30:00"), null);
    expect([hm(start), hm(end)]).toEqual(["28 10:30", "28 11:30"]);
  });

  it("moves to tomorrow 09:00 when the slot would run past midnight", () => {
    // Regression: after 23:00 the picker opened with an end before its start.
    const { start, end } = defaultScheduleSlot(at("2026-09-28T23:10:00"), null);
    expect([hm(start), hm(end)]).toEqual(["29 09:00", "29 10:00"]);
  });

  it("also when a long estimate would cross midnight", () => {
    const { start, end } = defaultScheduleSlot(at("2026-09-28T21:40:00"), 180);
    expect([hm(start), hm(end)]).toEqual(["29 09:00", "29 12:00"]);
  });

  it("treats ending at exactly midnight as crossing it", () => {
    const { start } = defaultScheduleSlot(at("2026-09-28T22:45:00"), 60);
    expect(hm(start)).toBe("29 09:00");
  });

  it("suggests tomorrow 09:00, not midnight, after 23:30", () => {
    const { start } = defaultScheduleSlot(at("2026-09-28T23:40:00"), 30);
    expect(hm(start)).toBe("29 09:00");
  });

  it("allows a slot that ends just before midnight", () => {
    const { start, end } = defaultScheduleSlot(at("2026-09-28T22:10:00"), 60);
    expect([hm(start), hm(end)]).toEqual(["28 22:30", "28 23:30"]);
  });
});

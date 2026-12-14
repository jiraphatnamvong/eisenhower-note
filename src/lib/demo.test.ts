import { describe, expect, it } from "vitest";

import {
  buildDemoBackup,
  localInstant,
  parseDemoClock,
  shiftDate,
} from "./demo";

const NOW = new Date("2026-12-14T05:00:00Z");

describe("shiftDate", () => {
  it("moves across month and year ends", () => {
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("localInstant", () => {
  it("turns local wall-clock time into UTC", () => {
    // Bangkok is UTC+7: getTimezoneOffset() = -420.
    expect(
      localInstant({ today: "2026-12-14", offsetMinutes: -420 }, 0, "09:00"),
    ).toBe("2026-12-14T02:00:00.000Z");
    // Honolulu is UTC-10: 600.
    expect(
      localInstant({ today: "2026-12-14", offsetMinutes: 600 }, 1, "19:00"),
    ).toBe("2026-12-16T05:00:00.000Z");
  });
});

describe("parseDemoClock", () => {
  it("accepts the visitor's date and offset", () => {
    expect(parseDemoClock("2026-12-15", "-420", NOW)).toEqual({
      today: "2026-12-15",
      offsetMinutes: -420,
    });
  });

  it.each([
    [undefined, undefined],
    ["", ""],
    ["2026-02-30", "abc"],
    ["2020-01-01", "9999"],
    ["14/12/2026", "1.5"],
  ])("falls back to UTC today for %j / %j", (today, offset) => {
    expect(parseDemoClock(today, offset, NOW)).toEqual({
      today: "2026-12-14",
      offsetMinutes: 0,
    });
  });
});

describe("buildDemoBackup", () => {
  const clock = { today: "2026-12-14", offsetMinutes: -420 };
  let n = 0;
  const backup = buildDemoBackup(clock, () => `id-${++n}`, NOW);
  const taskIds = new Set(backup.tasks.map((t) => t.id));

  it("is a version-2 backup with unique ids", () => {
    expect(backup.version).toBe(2);
    const all = [
      ...backup.tasks,
      ...backup.scheduled_blocks,
      ...backup.task_completions,
      ...backup.notes,
    ].map((r) => r.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("fills the inbox and every quadrant", () => {
    const open = backup.tasks.filter((t) => t.status !== "done");
    for (const q of [0, 1, 2, 3, 4]) {
      expect(open.some((t) => t.quadrant === q && t.repeats === "none")).toBe(
        true,
      );
    }
    // More than 5 in Q1 would open the demo on a warning.
    expect(open.filter((t) => t.quadrant === 1).length).toBeLessThanOrEqual(5);
  });

  it("points every slot and check-off at a sample task", () => {
    for (const row of [
      ...backup.scheduled_blocks,
      ...backup.task_completions,
    ]) {
      expect(taskIds.has(row.task_id)).toBe(true);
    }
  });

  it("puts slots on the visitor's day and checks off routines only", () => {
    const routines = new Set(
      backup.tasks.filter((t) => t.repeats !== "none").map((t) => t.id),
    );
    for (const c of backup.task_completions) {
      expect(routines.has(c.task_id)).toBe(true);
      expect(c.occurrence_date < clock.today).toBe(true);
    }
    // Today's 10:00 in Bangkok is 03:00 UTC.
    expect(backup.scheduled_blocks.map((b) => b.start_at)).toContain(
      "2026-12-14T03:00:00.000Z",
    );
    for (const b of backup.scheduled_blocks) {
      expect(Date.parse(b.end_at)).toBeGreaterThan(Date.parse(b.start_at));
    }
  });

  it("orders tasks within each quadrant", () => {
    const q2 = backup.tasks.filter((t) => t.quadrant === 2);
    const positions = q2.map((t) => t.position);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});

import { describe, expect, it } from "vitest";

import type { Block, Note, Task } from "@/lib/data";

import {
  buildExportPayload,
  buildIcs,
  buildMarkdown,
  describeImport,
} from "./export";

function task(partial: Partial<Task>): Task {
  return {
    id: "t",
    user_id: "u1",
    title: "Write report",
    notes_md: null,
    quadrant: 2,
    status: "open",
    deadline: null,
    est_minutes: null,
    repeats: "none",
    position: 0,
    created_at: "2026-09-01T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

function block(partial: Partial<Block>): Block {
  return {
    id: "b1",
    task_id: "t",
    user_id: "u1",
    start_at: "2026-09-08T09:00:00Z",
    end_at: "2026-09-08T10:00:00Z",
    recurrence: "none",
    repeat_until: null,
    created_at: "2026-09-01T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    ...partial,
  };
}

const NOW = new Date("2026-09-07T12:00:00Z");

describe("buildExportPayload", () => {
  it("is version 2: four tables plus metadata, no tags", () => {
    const payload = buildExportPayload([task({})], [block({})], [], [], NOW);
    expect(payload.version).toBe(2);
    expect(payload.tasks).toHaveLength(1);
    expect(payload.scheduled_blocks).toHaveLength(1);
    expect(payload.task_completions).toEqual([]);
    expect(payload.notes).toEqual([]);
    expect(payload).not.toHaveProperty("tags");
    expect(payload.exported_at).toBe(NOW.toISOString());
  });
});

describe("describeImport", () => {
  const none = { added: 0, skipped: 0 };
  it("lists what was added and counts the rest", () => {
    expect(
      describeImport({
        tasks: { added: 3, skipped: 40 },
        scheduled_blocks: { added: 1, skipped: 2 },
        task_completions: none,
        notes: { added: 1, skipped: 0 },
      }),
    ).toBe(
      "Added 3 tasks, 1 slot and 1 note. 42 items were already here or had no matching task.",
    );
  });

  it("says so when nothing was new", () => {
    expect(
      describeImport({
        tasks: { added: 0, skipped: 1 },
        scheduled_blocks: none,
        task_completions: none,
        notes: none,
      }),
    ).toBe(
      "Nothing new to add. 1 item was already here or had no matching task.",
    );
  });

  it("handles a single kind of row", () => {
    expect(
      describeImport({
        tasks: { added: 2, skipped: 0 },
        scheduled_blocks: none,
        task_completions: none,
        notes: none,
      }),
    ).toBe("Added 2 tasks.");
  });
});

describe("buildMarkdown", () => {
  it("groups tasks by quadrant with metadata", () => {
    const tasks = [
      task({ id: "a", quadrant: 0, title: "Inbox thing" }),
      task({
        id: "b",
        quadrant: 1,
        title: "Urgent",
        deadline: "2026-09-11",
        est_minutes: 60,
      }),
      task({ id: "c", quadrant: 4, title: "Old", status: "done" }),
    ];
    const md = buildMarkdown(tasks, [], [], NOW);
    expect(md).toContain("## Inbox (1)");
    expect(md).toContain("## Q1 · Do (1)");
    expect(md).toContain("- [ ] Urgent — _deadline 2026-09-11 · est. 60m_");
    expect(md).toContain("## Q4 · Delete (1)");
    expect(md).toContain("- [x] Old\n");
  });

  it("includes scheduled times and notes", () => {
    const tasks = [
      task({ id: "t", notes_md: "- [ ] step one\n- [x] step two" }),
    ];
    // Local times: a UTC fixture lands on Monday in Honolulu.
    const slot = block({
      start_at: "2026-09-08T09:00:00",
      end_at: "2026-09-08T10:00:00",
    });
    const md = buildMarkdown(tasks, [slot], [], NOW);
    expect(md).toContain("scheduled: Tue Sep 8, 9:00");
    expect(md).toContain("  - [ ] step one");
  });

  it("appends a Notes section", () => {
    const notes: Note[] = [
      {
        id: "n1",
        user_id: "u1",
        title: "Trip ideas",
        content_md: "- Lisbon\n- Kyoto",
        created_at: "2026-09-01T08:00:00Z",
        updated_at: "2026-09-01T08:00:00Z",
      },
    ];
    const md = buildMarkdown([task({})], [], notes, NOW);
    expect(md).toContain("## Notes (1)");
    expect(md).toContain("### Trip ideas");
    expect(md).toContain("- Lisbon");
  });
});

describe("buildIcs", () => {
  const tasksById = new Map([["t", task({})]]);
  // Local wall-clock times (no "Z"), so expectations hold in any time zone.
  const MONDAY = new Date("2026-09-07T12:00:00");
  const local = (partial: Partial<Block>) =>
    block({
      start_at: "2026-09-08T09:00:00",
      end_at: "2026-09-08T10:00:00",
      ...partial,
    });
  const ics = (blocks: Block[], now = MONDAY) =>
    buildIcs(blocks, tasksById, now, NOW, "Asia/Bangkok");

  it("emits a valid VCALENDAR envelope and VEVENT", () => {
    const out = ics([local({})]);
    expect(out).toContain("BEGIN:VCALENDAR");
    expect(out).toContain("VERSION:2.0");
    expect(out).toContain("PRODID:-//Eisenhower Note//EN");
    expect(out).toContain("X-WR-TIMEZONE:Asia/Bangkok");
    expect(out).toContain("BEGIN:VEVENT");
    expect(out).toContain("UID:b1@eisenhower-note");
    expect(out).toContain("DTSTAMP:20260907T120000Z");
    expect(out).toContain("SUMMARY:Write report");
    expect(out).toContain("END:VCALENDAR");
    expect(out).toContain("\r\n");
  });

  it("writes local wall-clock times, so weekly slots survive daylight saving", () => {
    const out = ics([local({ recurrence: "weekly" })]);
    expect(out).toContain("DTSTART:20260908T090000\r\n");
    expect(out).toContain("DTEND:20260908T100000\r\n");
  });

  it("recurring blocks become RRULE events", () => {
    expect(ics([local({ recurrence: "weekly" })])).toContain(
      "RRULE:FREQ=WEEKLY\r\n",
    );
    expect(ics([local({ recurrence: "daily" })])).toContain(
      "RRULE:FREQ=DAILY\r\n",
    );
  });

  it("ends a series at its repeat_until", () => {
    // Ended Friday 06:00: the last occurrence is Thursday 09:00.
    const out = ics([
      local({ recurrence: "daily", repeat_until: "2026-09-11T06:00:00" }),
    ]);
    expect(out).toContain("RRULE:FREQ=DAILY;UNTIL=20260911T055959");
  });

  it("leaves out a series that ended before its first occurrence", () => {
    const out = ics([
      local({ recurrence: "daily", repeat_until: "2026-09-08T08:00:00" }),
    ]);
    expect(out).not.toContain("BEGIN:VEVENT");
  });

  it("covers this week from Monday plus the next 4 weeks", () => {
    const now = new Date("2026-09-10T12:00:00"); // Thursday
    const monday = local({ start_at: "2026-09-07T09:00:00" }); // earlier this week
    const lastWeek = local({ id: "old", start_at: "2026-09-06T09:00:00" });
    const inWeek5 = local({ id: "w5", start_at: "2026-10-11T09:00:00" });
    const week6 = local({ id: "w6", start_at: "2026-10-12T09:00:00" });
    const out = ics([monday, lastWeek, inWeek5, week6], now);
    expect(out).toContain("UID:b1@eisenhower-note");
    expect(out).toContain("UID:w5@eisenhower-note");
    expect(out).not.toContain("UID:old@eisenhower-note");
    expect(out).not.toContain("UID:w6@eisenhower-note");
  });

  it("marks slots of done tasks", () => {
    const byId = new Map([["t", task({ status: "done" })]]);
    expect(buildIcs([local({})], byId, MONDAY, NOW, "UTC")).toContain(
      "DESCRIPTION:Eisenhower Note — Q2 (done)",
    );
  });

  it("escapes ICS text metacharacters in titles", () => {
    const byId = new Map([["t", task({ title: "Plan; review, Q3\\final" })]]);
    const out = buildIcs([local({})], byId, MONDAY, NOW, "UTC");
    expect(out).toContain("SUMMARY:Plan\\; review\\, Q3\\\\final");
  });
});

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
    const md = buildMarkdown(tasks, [block({})], [], NOW);
    expect(md).toContain("scheduled: Tue Sep 8");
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

describe("buildIcs (FR-C6)", () => {
  const tasksById = new Map([["t", task({})]]);

  it("emits a valid VCALENDAR envelope and VEVENT", () => {
    const ics = buildIcs([block({})], tasksById, NOW);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//Eisenhower Note//EN");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:b1@eisenhower-note");
    expect(ics).toContain("DTSTART:20260908T090000Z");
    expect(ics).toContain("DTEND:20260908T100000Z");
    expect(ics).toContain("SUMMARY:Write report");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("\r\n");
  });

  it("recurring blocks become RRULE events", () => {
    const ics = buildIcs([block({ recurrence: "weekly" })], tasksById, NOW);
    expect(ics).toContain("RRULE:FREQ=WEEKLY");
    const daily = buildIcs([block({ recurrence: "daily" })], tasksById, NOW);
    expect(daily).toContain("RRULE:FREQ=DAILY");
  });

  it("skips one-off blocks outside the export window", () => {
    const old = block({
      start_at: "2026-01-01T09:00:00Z",
      end_at: "2026-01-01T10:00:00Z",
    });
    expect(buildIcs([old], tasksById, NOW)).not.toContain("BEGIN:VEVENT");
  });

  it("escapes ICS text metacharacters in titles", () => {
    const byId = new Map([["t", task({ title: "Plan; review, Q3\\final" })]]);
    const ics = buildIcs([block({})], byId, NOW);
    expect(ics).toContain("SUMMARY:Plan\\; review\\, Q3\\\\final");
  });
});

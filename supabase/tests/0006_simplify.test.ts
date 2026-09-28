// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

import { ALICE, BOB, asUser, createDb } from "./db";

const MIGRATION = "0006_simplify.sql";

type Tx = Pick<PGlite, "query" | "exec">;

const T_TASK = "a0000000-0000-0000-0000-000000000001";
const T_ROUTINE = "a0000000-0000-0000-0000-000000000002";
const T_ODD = "a0000000-0000-0000-0000-000000000003";
const T_ARCHIVED = "a0000000-0000-0000-0000-000000000004";

/** State left by 0005 plus things the old app could still write. */
async function seedBefore0006(db: PGlite) {
  await db.query(
    `insert into tasks (id, user_id, title, status, type, repeats, updated_at) values
       ($1, $5, 'Plain', 'open', 'task', 'none', '2026-09-01 10:00+00'),
       ($2, $5, 'Meditate', 'open', 'routine', 'daily', '2026-09-02 10:00+00'),
       ($3, $5, 'Routine made by v1.2 before 0006', 'open', 'task', 'weekly', '2026-09-03 10:00+00'),
       ($4, $5, 'Archived after 0005', 'archived', 'task', 'none', '2026-09-04 10:00+00')`,
    [T_TASK, T_ROUTINE, T_ODD, T_ARCHIVED, ALICE],
  );
  await db.query(
    `insert into scheduled_blocks (task_id, user_id, start_at, end_at, recurrence, repeat_until)
     values ($1, $2, '2026-09-01 07:00+00', '2026-09-01 08:00+00', 'none', '2026-09-05 00:00+00')`,
    [T_TASK, ALICE],
  );
}

async function db0006() {
  return createDb({
    beforeMigration: { file: MIGRATION, run: seedBefore0006 },
  });
}

describe("0006: existing data", () => {
  it("keeps every cadence (routines stay routines) and turns archived into done", async () => {
    const db = await db0006();
    const { rows } = await db.query<{
      title: string;
      status: string;
      repeats: string;
      updated_at: Date;
    }>(`select title, status, repeats, updated_at from tasks order by id`);
    expect(rows.map((r) => [r.title, r.status, r.repeats])).toEqual([
      ["Plain", "open", "none"],
      ["Meditate", "open", "daily"],
      // Regression: the v1.2 app sets only `repeats`, so between its deploy
      // and 0006 a new routine has type 'task'. It must stay a routine.
      ["Routine made by v1.2 before 0006", "open", "weekly"],
      ["Archived after 0005", "done", "none"],
    ]);
    // Last-changed times are untouched by the clean-up.
    expect(rows[3].updated_at.toISOString()).toBe("2026-09-04T10:00:00.000Z");
  });

  it("clears end dates on one-off blocks", async () => {
    const db = await db0006();
    const { rows } = await db.query<{ repeat_until: Date | null }>(
      `select repeat_until from scheduled_blocks`,
    );
    expect(rows).toEqual([{ repeat_until: null }]);
  });
});

describe("0006: the simpler model", () => {
  it("has no type column, no tags, no archived status", async () => {
    const db = await createDb();
    const { rows: columns } = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns
        where table_name = 'tasks' and column_name = 'type'`,
    );
    expect(columns).toHaveLength(0);
    const { rows: tables } = await db.query<{ n: number }>(
      `select count(*)::int as n from information_schema.tables
        where table_name in ('tags', 'task_tags')`,
    );
    expect(tables[0].n).toBe(0);
    await expect(
      asUser(db, ALICE, (tx) =>
        tx.query(`insert into tasks (title, status) values ('x', 'archived')`),
      ),
    ).rejects.toThrow(/invalid input value for enum/);
  });

  it("still ends a task's series when it's marked done", async () => {
    const db = await createDb();
    await asUser(db, ALICE, async (tx) => {
      const {
        rows: [task],
      } = await tx.query<{ id: string }>(
        `insert into tasks (title, repeats) values ('Stretch', 'daily') returning id`,
      );
      await tx.query(
        `insert into scheduled_blocks (task_id, start_at, end_at, recurrence)
         values ($1, '2026-09-21 07:00+00', '2026-09-21 07:30+00', 'daily')`,
        [task.id],
      );
      await tx.query(`update tasks set status = 'done' where id = $1`, [
        task.id,
      ]);
      const { rows } = await tx.query<{ ended: boolean }>(
        `select repeat_until is not null as ended from scheduled_blocks`,
      );
      expect(rows).toEqual([{ ended: true }]);
    });
  });

  it("refuses an end date on a one-off block", async () => {
    const db = await createDb();
    await expect(
      asUser(db, ALICE, async (tx) => {
        const {
          rows: [task],
        } = await tx.query<{ id: string }>(
          `insert into tasks (title) values ('Once') returning id`,
        );
        await tx.query(
          `insert into scheduled_blocks (task_id, start_at, end_at, repeat_until)
           values ($1, '2026-09-21 07:00+00', '2026-09-21 08:00+00', now())`,
          [task.id],
        );
      }),
    ).rejects.toThrow(/repeat_until_only_on_series/);
  });
});

// ---------------------------------------------------------------------------

const ID = {
  task: "b0000000-0000-0000-0000-000000000001",
  doneTask: "b0000000-0000-0000-0000-000000000002",
  block: "c0000000-0000-0000-0000-000000000001",
  doneSeries: "c0000000-0000-0000-0000-000000000002",
  orphanBlock: "c0000000-0000-0000-0000-000000000003",
  completion: "d0000000-0000-0000-0000-000000000001",
  note: "e0000000-0000-0000-0000-000000000001",
};

function backupV2() {
  return {
    version: 2,
    exported_at: "2026-09-28T00:00:00Z",
    tasks: [
      {
        id: ID.task,
        user_id: BOB, // ignored: rows go to whoever imports
        title: "Pay rent",
        notes_md: null,
        quadrant: 1,
        status: "open",
        deadline: "2026-10-01",
        est_minutes: 30,
        repeats: "none",
        position: 1024,
        created_at: "2026-09-01T00:00:00Z",
        updated_at: "2026-09-02T00:00:00Z",
      },
    ],
    scheduled_blocks: [
      {
        id: ID.block,
        task_id: ID.task,
        start_at: "2026-09-29T09:00:00Z",
        end_at: "2026-09-29T10:00:00Z",
        recurrence: "none",
        repeat_until: null,
      },
      {
        id: ID.orphanBlock,
        task_id: "ffffffff-0000-0000-0000-000000000000",
        start_at: "2026-09-29T09:00:00Z",
        end_at: "2026-09-29T10:00:00Z",
        recurrence: "none",
      },
    ],
    task_completions: [],
    notes: [{ id: ID.note, title: "Ideas", content_md: "…" }],
  };
}

async function importAs(
  tx: Tx,
  payload: unknown,
): Promise<Record<string, { added: number; skipped: number }>> {
  const { rows } = await tx.query<{ result: never }>(
    `select public.import_backup($1::jsonb) as result`,
    [JSON.stringify(payload)],
  );
  return rows[0].result;
}

describe("0006: import_backup", () => {
  it("adds what's missing and reports what it skipped", async () => {
    const db = await createDb();
    await asUser(db, ALICE, async (tx) => {
      const result = await importAs(tx, backupV2());
      expect(result).toEqual({
        tasks: { added: 1, skipped: 0 },
        scheduled_blocks: { added: 1, skipped: 1 }, // orphan skipped
        task_completions: { added: 0, skipped: 0 },
        notes: { added: 1, skipped: 0 },
      });
      const { rows } = await tx.query<{ user_id: string }>(
        `select user_id from tasks`,
      );
      expect(rows).toEqual([{ user_id: ALICE }]);
    });
  });

  it("never overwrites: a second import changes nothing", async () => {
    const db = await createDb();
    await asUser(db, ALICE, async (tx) => {
      await importAs(tx, backupV2());
      await tx.query(`update tasks set title = 'Pay rent (edited)'`);
      const second = await importAs(tx, backupV2());
      expect(second.tasks).toEqual({ added: 0, skipped: 1 });
      expect(second.notes).toEqual({ added: 0, skipped: 1 });
      const { rows } = await tx.query<{ title: string }>(
        `select title from tasks`,
      );
      expect(rows).toEqual([{ title: "Pay rent (edited)" }]);
    });
  });

  it("skips ids that belong to another account without touching them", async () => {
    const db = await createDb();
    await asUser(db, ALICE, (tx) => importAs(tx, backupV2()), {
      commit: true,
    });
    await asUser(db, BOB, async (tx) => {
      const result = await importAs(tx, backupV2());
      expect(result.tasks).toEqual({ added: 0, skipped: 1 });
      expect(result.scheduled_blocks.added).toBe(0);
      const { rows } = await tx.query(`select * from tasks`);
      expect(rows).toHaveLength(0);
    });
  });

  it("writes nothing if any row is invalid", async () => {
    const db = await createDb();
    const bad = backupV2();
    bad.notes.push({ id: "not-a-uuid", title: "x", content_md: "" });
    await asUser(db, ALICE, async (tx) => {
      await tx.exec("savepoint before_import");
      await expect(importAs(tx, bad)).rejects.toThrow();
      await tx.exec("rollback to savepoint before_import");
      const { rows } = await tx.query<{ n: number }>(
        `select (select count(*) from tasks)::int + (select count(*) from notes)::int as n`,
      );
      expect(rows[0].n).toBe(0);
    });
  });

  it("treats null arrays in a hand-edited file as empty", async () => {
    const db = await createDb();
    await asUser(db, ALICE, async (tx) => {
      const result = await importAs(tx, {
        ...backupV2(),
        scheduled_blocks: null,
        task_completions: null,
        notes: null,
      });
      expect(result.tasks.added).toBe(1);
      expect(result.notes).toEqual({ added: 0, skipped: 0 });
    });
  });

  it("rejects a file that isn't a backup", async () => {
    const db = await createDb();
    await expect(
      asUser(db, ALICE, (tx) => importAs(tx, { version: 7, tasks: [] })),
    ).rejects.toThrow(/Not an Eisenhower Note backup/);
  });

  it("reads version 1 files: archived → done, type and tags ignored, done series end", async () => {
    const db = await createDb();
    const v1 = {
      version: 1,
      tasks: [
        {
          id: ID.doneTask,
          title: "Old routine",
          quadrant: 0,
          status: "archived",
          type: "routine",
          repeats: "daily",
          position: 0,
          updated_at: "2026-09-10T12:00:00Z",
        },
      ],
      scheduled_blocks: [
        {
          id: ID.doneSeries,
          task_id: ID.doneTask,
          start_at: "2026-09-01T07:00:00Z",
          end_at: "2026-09-01T07:30:00Z",
          recurrence: "daily",
        },
      ],
      task_completions: [
        {
          id: ID.completion,
          task_id: ID.doneTask,
          occurrence_date: "2026-09-05",
        },
      ],
      tags: [{ id: "t", name: "work" }],
      notes: [],
    };
    await asUser(db, ALICE, async (tx) => {
      const result = await importAs(tx, v1);
      expect(result.task_completions).toEqual({ added: 1, skipped: 0 });
      const { rows } = await tx.query<{
        status: string;
        repeats: string;
        repeat_until: Date;
      }>(
        `select t.status, t.repeats, b.repeat_until
           from tasks t join scheduled_blocks b on b.task_id = t.id`,
      );
      expect(rows[0].status).toBe("done");
      expect(rows[0].repeats).toBe("daily");
      expect(rows[0].repeat_until.toISOString()).toBe(
        "2026-09-10T12:00:00.000Z",
      );
    });
  });

  it("can't be run by someone who isn't signed in", async () => {
    const db = await createDb();
    await expect(
      asUser(db, "", (tx) => importAs(tx, backupV2())),
    ).rejects.toThrow();
  });
});

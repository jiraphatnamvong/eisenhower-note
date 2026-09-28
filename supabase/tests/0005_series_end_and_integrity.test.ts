// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

import { ALICE, BOB, asUser, createDb } from "./db";

const MIGRATION = "0005_series_end_and_integrity.sql";

type Tx = Pick<PGlite, "query" | "exec">;

async function insertTask(
  tx: Tx,
  fields: { title?: string; status?: string; routine?: boolean } = {},
): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    `insert into tasks (title, status, type, repeats)
     values ($1, $2, $3, $4) returning id`,
    [
      fields.title ?? "Task",
      fields.status ?? "open",
      fields.routine ? "routine" : "task",
      fields.routine ? "daily" : "none",
    ],
  );
  return rows[0].id;
}

async function insertBlock(
  tx: Tx,
  taskId: string,
  recurrence: "none" | "daily" | "weekly",
): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    `insert into scheduled_blocks (task_id, start_at, end_at, recurrence)
     values ($1, '2026-09-21 07:00+00', '2026-09-21 08:00+00', $2) returning id`,
    [taskId, recurrence],
  );
  return rows[0].id;
}

async function repeatUntil(tx: Tx, blockId: string): Promise<Date | null> {
  const { rows } = await tx.query<{ repeat_until: Date | null }>(
    `select repeat_until from scheduled_blocks where id = $1`,
    [blockId],
  );
  return rows[0].repeat_until;
}

describe("0005: marking a task done ends its series", () => {
  it("sets repeat_until on open series only", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx, { routine: true });
      const series = await insertBlock(tx, task, "daily");
      const oneOff = await insertBlock(tx, task, "none");
      const ended = await insertBlock(tx, task, "weekly");
      await tx.query(
        `update scheduled_blocks set repeat_until = '2026-09-01 00:00+00' where id = $1`,
        [ended],
      );

      await tx.query(`update tasks set status = 'done' where id = $1`, [task]);

      expect(await repeatUntil(tx, series)).toBeInstanceOf(Date);
      expect(await repeatUntil(tx, oneOff)).toBeNull();
      expect((await repeatUntil(tx, ended))?.toISOString()).toBe(
        "2026-09-01T00:00:00.000Z",
      );
    });
  });

  it("keeps the end when the done task is edited or reopened", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx);
      const series = await insertBlock(tx, task, "daily");
      await tx.query(`update tasks set status = 'done' where id = $1`, [task]);
      const end = await repeatUntil(tx, series);

      await tx.query(`update tasks set title = 'Typo fixed' where id = $1`, [
        task,
      ]);
      await tx.query(`update tasks set status = 'open' where id = $1`, [task]);

      expect(await repeatUntil(tx, series)).toEqual(end);
    });
  });

  it("still ends series when the v1.1 app archives a task", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx);
      const series = await insertBlock(tx, task, "weekly");
      await tx.query(`update tasks set status = 'archived' where id = $1`, [
        task,
      ]);
      expect(await repeatUntil(tx, series)).toBeInstanceOf(Date);
    });
  });

  it("lets the v1.1 'Remove future blocks' turn an ended series into a one-off", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx);
      const series = await insertBlock(tx, task, "daily");
      await tx.query(`update tasks set status = 'done' where id = $1`, [task]);
      await expect(
        tx.query(
          `update scheduled_blocks set recurrence = 'none' where id = $1`,
          [series],
        ),
      ).resolves.toBeDefined();
    });
  });

  it("stamps updated_at on blocks when they change", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx);
      const block = await insertBlock(tx, task, "none");
      await tx.query(
        `update scheduled_blocks set updated_at = '2000-01-01' where id = $1`,
        [block],
      );
      await tx.query(
        `update scheduled_blocks set end_at = '2026-09-21 09:00+00' where id = $1`,
        [block],
      );
      const { rows } = await tx.query<{ updated_at: Date }>(
        `select updated_at from scheduled_blocks where id = $1`,
        [block],
      );
      expect(rows[0].updated_at.getFullYear()).toBeGreaterThan(2000);
    });
  });
});

describe("0005: the v1.2 app in the deploy window", () => {
  it("can turn a routine back into a task by setting repeats alone", async () => {
    // Regression: v1.2 never writes tasks.type; the v1.1 check
    // routines_must_repeat rejected this until 0006 dropped the column.
    const db = await createDb({ upTo: MIGRATION });
    await asUser(db, ALICE, async (tx) => {
      const task = await insertTask(tx, { routine: true });
      await expect(
        tx.query(`update tasks set repeats = 'none' where id = $1`, [task]),
      ).resolves.toBeDefined();
    });
  });
});

describe("0005: existing data", () => {
  const T_DONE = "a0000000-0000-0000-0000-00000000000d";
  const T_ARCHIVED = "a0000000-0000-0000-0000-00000000000a";
  const T_OPEN = "a0000000-0000-0000-0000-00000000000f";

  async function seed(db: PGlite) {
    await db.query(
      `insert into tasks (id, user_id, title, status, updated_at) values
         ($1, $4, 'Done', 'done', '2026-09-10 12:00+00'),
         ($2, $4, 'Archived', 'archived', '2026-09-11 12:00+00'),
         ($3, $4, 'Open', 'open', '2026-09-12 12:00+00')`,
      [T_DONE, T_ARCHIVED, T_OPEN, ALICE],
    );
    await db.query(
      `insert into scheduled_blocks (task_id, user_id, start_at, end_at, recurrence) values
         ($1, $4, '2026-09-01 07:00+00', '2026-09-01 08:00+00', 'daily'),
         ($2, $4, '2026-09-01 07:00+00', '2026-09-01 08:00+00', 'weekly'),
         ($3, $4, '2026-09-01 07:00+00', '2026-09-01 08:00+00', 'daily'),
         ($1, $4, '2026-09-02 07:00+00', '2026-09-02 08:00+00', 'none')`,
      [T_DONE, T_ARCHIVED, T_OPEN, ALICE],
    );
  }

  it("ends old series where the app used to, and turns archived into done", async () => {
    const db = await createDb({
      upTo: MIGRATION,
      beforeMigration: { file: MIGRATION, run: seed },
    });
    const { rows: blocks } = await db.query<{
      title: string;
      recurrence: string;
      repeat_until: Date | null;
    }>(
      `select t.title, b.recurrence, b.repeat_until
         from scheduled_blocks b join tasks t on t.id = b.task_id
        order by t.title, b.recurrence`, // enum order: none, daily, weekly
    );
    expect(
      blocks.map((b) => [b.title, b.recurrence, b.repeat_until?.toISOString()]),
    ).toEqual([
      ["Archived", "weekly", "2026-09-11T12:00:00.000Z"],
      ["Done", "none", undefined],
      ["Done", "daily", "2026-09-10T12:00:00.000Z"],
      ["Open", "daily", undefined],
    ]);

    const { rows: tasks } = await db.query<{
      title: string;
      status: string;
      updated_at: Date;
    }>(`select title, status, updated_at from tasks order by title`);
    expect(tasks.map((t) => [t.title, t.status])).toEqual([
      ["Archived", "done"],
      ["Done", "done"],
      ["Open", "open"],
    ]);
    // The conversion keeps the real last-changed time.
    expect(tasks[0].updated_at.toISOString()).toBe("2026-09-11T12:00:00.000Z");
  });

  it("stops with a clear message if a block belongs to another account", async () => {
    await expect(
      createDb({
        upTo: MIGRATION,
        beforeMigration: {
          file: MIGRATION,
          run: async (db) => {
            await seed(db);
            await db.query(
              `insert into scheduled_blocks (task_id, user_id, start_at, end_at)
               values ($1, $2, '2026-09-03 07:00+00', '2026-09-03 08:00+00')`,
              [T_OPEN, BOB],
            );
          },
        },
      }),
    ).rejects.toThrow(/belong to a different account/);
  });
});

describe("0005: ownership and access", () => {
  it("rejects a block pointing at another account's task", async () => {
    const db = await createDb({ upTo: MIGRATION });
    const aliceTask = await asUser(db, ALICE, (tx) => insertTask(tx), {
      commit: true,
    });
    await expect(
      asUser(db, BOB, (tx) => insertBlock(tx, aliceTask, "none")),
    ).rejects.toThrow(/scheduled_blocks_task_owner_fkey/);
    await expect(
      asUser(db, BOB, (tx) =>
        tx.query(
          `insert into task_completions (task_id, occurrence_date) values ($1, '2026-09-28')`,
          [aliceTask],
        ),
      ),
    ).rejects.toThrow(/task_completions_task_owner_fkey/);
  });

  it("has exactly one policy on each user table", async () => {
    const db = await createDb({ upTo: MIGRATION });
    const { rows } = await db.query<{ tablename: string; n: number }>(
      `select tablename, count(*)::int as n from pg_policies
        where tablename in ('tasks', 'scheduled_blocks', 'task_completions', 'notes')
        group by tablename order by tablename`,
    );
    expect(rows).toEqual([
      { tablename: "notes", n: 1 },
      { tablename: "scheduled_blocks", n: 1 },
      { tablename: "task_completions", n: 1 },
      { tablename: "tasks", n: 1 },
    ]);
  });

  it("still keeps every table private to its owner", async () => {
    const db = await createDb({ upTo: MIGRATION });
    await asUser(
      db,
      ALICE,
      async (tx) => {
        const task = await insertTask(tx, { routine: true });
        await insertBlock(tx, task, "daily");
        await tx.query(
          `insert into task_completions (task_id, occurrence_date) values ($1, '2026-09-28')`,
          [task],
        );
        await tx.query(`insert into notes (title) values ('Private')`);
      },
      { commit: true },
    );

    const seen = await asUser(db, BOB, async (tx) => {
      const counts: Record<string, number> = {};
      for (const table of [
        "tasks",
        "scheduled_blocks",
        "task_completions",
        "notes",
      ]) {
        const { rows } = await tx.query<{ n: number }>(
          `select count(*)::int as n from ${table}`,
        );
        counts[table] = rows[0].n;
      }
      const updated = await tx.query(`update tasks set title = 'hacked'`);
      counts.updated = updated.affectedRows ?? 0;
      return counts;
    });
    expect(seen).toEqual({
      tasks: 0,
      scheduled_blocks: 0,
      task_completions: 0,
      notes: 0,
      updated: 0,
    });

    await expect(
      asUser(db, BOB, (tx) =>
        tx.query(`insert into notes (user_id, title) values ($1, 'planted')`, [
          ALICE,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

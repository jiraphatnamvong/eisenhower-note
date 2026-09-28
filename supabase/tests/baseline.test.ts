// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALICE, BOB, asUser, createDb } from "./db";

// Guards for the schema as it stood at v1.1 (migrations 0001–0004). They
// prove the harness works and pin the behaviour later migrations must keep.
describe("baseline schema (0001–0004)", () => {
  it("fills user_id from the signed-in user", async () => {
    const db = await createDb({ upTo: "0004_notes.sql" });
    const { rows } = await asUser(db, ALICE, (tx) =>
      tx.query<{ user_id: string }>(
        `insert into tasks (title) values ('Pay rent') returning user_id`,
      ),
    );
    expect(rows[0].user_id).toBe(ALICE);
  });

  it("hides one user's tasks from another", async () => {
    const db = await createDb({ upTo: "0004_notes.sql" });
    await asUser(
      db,
      ALICE,
      (tx) => tx.query(`insert into tasks (title) values ('Alice only')`),
      { commit: true },
    );
    const { rows } = await asUser(db, BOB, (tx) =>
      tx.query(`select * from tasks`),
    );
    expect(rows).toHaveLength(0);
  });

  it("refuses a row planted in another user's account", async () => {
    const db = await createDb({ upTo: "0004_notes.sql" });
    await expect(
      asUser(db, BOB, (tx) =>
        tx.query(`insert into tasks (user_id, title) values ($1, 'planted')`, [
          ALICE,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("deletes a task's blocks and check-offs with it", async () => {
    const db = await createDb({ upTo: "0004_notes.sql" });
    const count = await asUser(db, ALICE, async (tx) => {
      const {
        rows: [task],
      } = await tx.query<{ id: string }>(
        `insert into tasks (title, type, repeats) values ('Meditate', 'routine', 'daily') returning id`,
      );
      await tx.query(
        `insert into scheduled_blocks (task_id, start_at, end_at, recurrence)
         values ($1, '2026-09-21 07:00+00', '2026-09-21 07:15+00', 'daily')`,
        [task.id],
      );
      await tx.query(
        `insert into task_completions (task_id, occurrence_date) values ($1, '2026-09-21')`,
        [task.id],
      );
      await tx.query(`delete from tasks where id = $1`, [task.id]);
      const { rows } = await tx.query<{ n: number }>(
        `select (select count(*) from scheduled_blocks)::int
              + (select count(*) from task_completions)::int as n`,
      );
      return rows[0].n;
    });
    expect(count).toBe(0);
  });
});

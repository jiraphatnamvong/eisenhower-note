// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

import { buildDemoBackup } from "../../src/lib/demo";

import { ALICE, asUser, createDb } from "./db";

const OLD_GUEST = "c0000000-0000-0000-0000-000000000001";
const NEW_GUEST = "c0000000-0000-0000-0000-000000000002";
const OLD_REAL = "c0000000-0000-0000-0000-000000000003";

async function seedUsers(db: PGlite) {
  await db.query(
    `insert into auth.users (id, email, is_anonymous, created_at) values
       ($1, null, true,  now() - interval '8 days'),
       ($2, null, true,  now() - interval '6 days'),
       ($3, 'old@example.com', false, now() - interval '400 days')`,
    [OLD_GUEST, NEW_GUEST, OLD_REAL],
  );
  for (const user of [OLD_GUEST, NEW_GUEST, OLD_REAL]) {
    await asUser(
      db,
      user,
      (tx) => tx.query(`insert into tasks (title) values ('Mine')`),
      { commit: true },
    );
  }
}

async function userIds(db: PGlite) {
  const { rows } = await db.query<{ id: string }>(
    `select id from auth.users order by id`,
  );
  return rows.map((r) => r.id);
}

describe("0007: purge_stale_guests", () => {
  it("deletes only guests past 7 days, with their data", async () => {
    const db = await createDb();
    await seedUsers(db);

    const removed = await asUser(db, ALICE, (tx) =>
      tx.query<{ n: number }>(`select public.purge_stale_guests() as n`),
    );
    expect(removed.rows[0].n).toBe(1);

    // asUser rolled that back; run it for real to check what's left.
    await db.query(`select public.purge_stale_guests()`);
    const ids = await userIds(db);
    expect(ids).not.toContain(OLD_GUEST);
    expect(ids).toEqual(expect.arrayContaining([NEW_GUEST, OLD_REAL, ALICE]));

    const { rows } = await db.query<{ user_id: string }>(
      `select user_id from tasks`,
    );
    expect(rows.map((r) => r.user_id).sort()).toEqual(
      [NEW_GUEST, OLD_REAL].sort(),
    );
  });

  it("does nothing when no guest is old enough", async () => {
    const db = await createDb();
    const { rows } = await db.query<{ n: number }>(
      `select public.purge_stale_guests() as n`,
    );
    expect(rows[0].n).toBe(0);
  });
});

describe("guest demo workspace", () => {
  it("loads completely through import_backup, private to the guest", async () => {
    const db = await createDb();
    await db.query(
      `insert into auth.users (id, is_anonymous) values ($1, true)`,
      [NEW_GUEST],
    );
    const backup = buildDemoBackup({
      today: "2026-12-14",
      offsetMinutes: -420,
    });

    const result = await asUser(
      db,
      NEW_GUEST,
      async (tx) => {
        const { rows } = await tx.query<{
          r: Record<string, { added: number; skipped: number }>;
        }>(`select public.import_backup($1::jsonb) as r`, [
          JSON.stringify(backup),
        ]);
        return rows[0].r;
      },
      { commit: true },
    );
    expect(result).toEqual({
      tasks: { added: backup.tasks.length, skipped: 0 },
      scheduled_blocks: { added: backup.scheduled_blocks.length, skipped: 0 },
      task_completions: { added: backup.task_completions.length, skipped: 0 },
      notes: { added: backup.notes.length, skipped: 0 },
    });

    const seenByAlice = await asUser(db, ALICE, (tx) =>
      tx.query(`select 1 from tasks union all select 1 from notes`),
    );
    expect(seenByAlice.rows).toHaveLength(0);
  });
});

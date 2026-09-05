import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  completeOccurrence,
  listCompletions,
  uncompleteOccurrence,
} from "./completions";
import type { TaskCompletion } from "./types";

type Result = { data: unknown; error: { message: string } | null };

/** Chainable query-builder mock: every method returns itself, await resolves `result`. */
function mockClient(result: Result) {
  const builder: Record<string, unknown> = {};
  for (const m of [
    "select",
    "insert",
    "upsert",
    "update",
    "delete",
    "eq",
    "neq",
    "gte",
    "lt",
    "order",
    "single",
  ]) {
    builder[m] = vi.fn(() => builder);
  }
  builder.then = (resolve: (r: Result) => unknown) => resolve(result);
  const client = { from: vi.fn(() => builder) };
  return {
    client: client as unknown as SupabaseClient,
    from: client.from,
    builder,
  };
}

const row: TaskCompletion = {
  id: "c1",
  task_id: "t1",
  user_id: "u1",
  occurrence_date: "2026-09-05",
  created_at: "2026-09-05T07:00:00Z",
};

describe("listCompletions", () => {
  it("fetches a date range", async () => {
    const { client, from, builder } = mockClient({ data: [row], error: null });
    const out = await listCompletions(
      new Date("2026-09-01T00:00:00"),
      new Date("2026-09-08T00:00:00"),
      client,
    );
    expect(out).toEqual([row]);
    expect(from).toHaveBeenCalledWith("task_completions");
    expect(builder.gte).toHaveBeenCalledWith("occurrence_date", "2026-09-01");
    expect(builder.lt).toHaveBeenCalledWith("occurrence_date", "2026-09-08");
  });
});

describe("completeOccurrence", () => {
  it("upserts on (task_id, occurrence_date) — idempotent re-checks", async () => {
    const { client, builder } = mockClient({ data: row, error: null });
    const out = await completeOccurrence("t1", "2026-09-05", client);
    expect(builder.upsert).toHaveBeenCalledWith(
      { task_id: "t1", occurrence_date: "2026-09-05" },
      { onConflict: "task_id,occurrence_date" },
    );
    expect(out).toEqual(row);
  });
});

describe("uncompleteOccurrence", () => {
  it("deletes the matching row", async () => {
    const { client, builder } = mockClient({ data: null, error: null });
    await expect(
      uncompleteOccurrence("t1", "2026-09-05", client),
    ).resolves.toBeUndefined();
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("task_id", "t1");
    expect(builder.eq).toHaveBeenCalledWith("occurrence_date", "2026-09-05");
  });
});

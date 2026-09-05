import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { listBlocks, moveBlock, scheduleTask, unlinkBlock } from "./blocks";
import type { Block } from "./types";

type Result = { data: unknown; error: { message: string } | null };

/** Chainable query-builder mock: every method returns itself, await resolves `result`. */
function mockClient(result: Result) {
  const builder: Record<string, unknown> = {};
  for (const m of [
    "select",
    "insert",
    "update",
    "delete",
    "eq",
    "neq",
    "in",
    "or",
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

const blockRow: Block = {
  id: "b1",
  task_id: "t1",
  user_id: "u1",
  start_at: "2026-09-08T09:00:00.000Z",
  end_at: "2026-09-08T10:00:00.000Z",
  recurrence: "none",
  created_at: "2026-09-07T08:00:00.000Z",
};

describe("listBlocks", () => {
  it("fetches the week's blocks plus recurring ones", async () => {
    const { client, from, builder } = mockClient({
      data: [blockRow],
      error: null,
    });
    const blocks = await listBlocks(new Date("2026-09-07T00:00:00"), client);
    expect(blocks).toEqual([blockRow]);
    expect(from).toHaveBeenCalledWith("scheduled_blocks");
    expect(builder.or).toHaveBeenCalledWith(
      expect.stringContaining("recurrence.neq.none"),
    );
  });

  it("throws the Supabase error message", async () => {
    const { client } = mockClient({
      data: null,
      error: { message: "connection refused" },
    });
    await expect(
      listBlocks(new Date("2026-09-07T00:00:00"), client),
    ).rejects.toThrow("connection refused");
  });
});

describe("scheduleTask", () => {
  it("inserts a block with computed end time", async () => {
    const { client, builder } = mockClient({ data: blockRow, error: null });
    const block = await scheduleTask(
      "t1",
      new Date("2026-09-08T09:00:00.000Z"),
      60,
      "none",
      client,
    );
    expect(builder.insert).toHaveBeenCalledWith({
      task_id: "t1",
      start_at: "2026-09-08T09:00:00.000Z",
      end_at: "2026-09-08T10:00:00.000Z",
      recurrence: "none",
    });
    expect(block).toEqual(blockRow);
  });

  it("defaults recurrence to none", async () => {
    const { client, builder } = mockClient({ data: blockRow, error: null });
    await scheduleTask(
      "t1",
      new Date("2026-09-08T09:00:00.000Z"),
      30,
      undefined,
      client,
    );
    expect(builder.insert).toHaveBeenCalledWith(
      expect.objectContaining({ recurrence: "none" }),
    );
  });
});

describe("moveBlock", () => {
  it("updates start/end by id", async () => {
    const { client, builder } = mockClient({ data: blockRow, error: null });
    await moveBlock(
      "b1",
      new Date("2026-09-09T11:00:00.000Z"),
      new Date("2026-09-09T12:00:00.000Z"),
      client,
    );
    expect(builder.update).toHaveBeenCalledWith({
      start_at: "2026-09-09T11:00:00.000Z",
      end_at: "2026-09-09T12:00:00.000Z",
    });
    expect(builder.eq).toHaveBeenCalledWith("id", "b1");
  });
});

describe("unlinkBlock", () => {
  it("deletes the block row only", async () => {
    const { client, builder, from } = mockClient({ data: null, error: null });
    await expect(unlinkBlock("b1", client)).resolves.toBeUndefined();
    expect(from).toHaveBeenCalledWith("scheduled_blocks");
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("id", "b1");
  });
});

import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { importJson } from "./export";

function mockClient(result: {
  data: unknown;
  error: { message: string } | null;
}) {
  const rpc = vi.fn(async () => result);
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

const RESULT = {
  tasks: { added: 1, skipped: 0 },
  scheduled_blocks: { added: 0, skipped: 0 },
  task_completions: { added: 0, skipped: 0 },
  notes: { added: 0, skipped: 0 },
};

describe("importJson", () => {
  it("hands the whole backup to import_backup and returns its counts", async () => {
    const { client, rpc } = mockClient({ data: RESULT, error: null });
    const payload = { version: 2, tasks: [{ id: "t1", title: "Pay rent" }] };
    await expect(importJson(JSON.stringify(payload), client)).resolves.toEqual(
      RESULT,
    );
    expect(rpc).toHaveBeenCalledWith("import_backup", { payload });
  });

  it("accepts version 1 files (the database maps them)", async () => {
    const { client, rpc } = mockClient({ data: RESULT, error: null });
    await importJson(JSON.stringify({ version: 1, tasks: [] }), client);
    expect(rpc).toHaveBeenCalledOnce();
  });

  it("rejects files that aren't JSON or aren't backups, without calling the database", async () => {
    const { client, rpc } = mockClient({ data: RESULT, error: null });
    await expect(importJson("not json", client)).rejects.toThrow(
      "That file isn't a JSON backup.",
    );
    await expect(
      importJson(JSON.stringify({ version: 3, tasks: [] }), client),
    ).rejects.toThrow("Not an Eisenhower Note export file.");
    await expect(
      importJson(JSON.stringify({ version: 2 }), client),
    ).rejects.toThrow("Not an Eisenhower Note export file.");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reports the database's error", async () => {
    const { client } = mockClient({
      data: null,
      error: { message: "invalid input syntax for type uuid" },
    });
    await expect(
      importJson(JSON.stringify({ version: 2, tasks: [] }), client),
    ).rejects.toThrow("Import failed: invalid input syntax for type uuid");
  });
});

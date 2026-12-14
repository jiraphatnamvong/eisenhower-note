import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { buildDemoBackup } from "@/lib/demo";

import { purgeStaleGuests, seedDemoWorkspace } from "./demo";

function mockClient(result: {
  data: unknown;
  error: { message: string } | null;
}) {
  const rpc = vi.fn(() => Promise.resolve(result));
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

describe("seedDemoWorkspace", () => {
  const backup = buildDemoBackup({ today: "2026-12-14", offsetMinutes: 0 });

  it("loads the sample workspace through import_backup", async () => {
    const { client, rpc } = mockClient({ data: {}, error: null });
    await seedDemoWorkspace(backup, client);
    expect(rpc).toHaveBeenCalledWith("import_backup", { payload: backup });
  });

  it("throws the database's error", async () => {
    const { client } = mockClient({ data: null, error: { message: "denied" } });
    await expect(seedDemoWorkspace(backup, client)).rejects.toThrow("denied");
  });
});

describe("purgeStaleGuests", () => {
  it("returns how many guests were removed", async () => {
    const { client, rpc } = mockClient({ data: 3, error: null });
    await expect(purgeStaleGuests(client)).resolves.toBe(3);
    expect(rpc).toHaveBeenCalledWith("purge_stale_guests");
  });

  it("throws the database's error", async () => {
    const { client } = mockClient({ data: null, error: { message: "nope" } });
    await expect(purgeStaleGuests(client)).rejects.toThrow("nope");
  });
});

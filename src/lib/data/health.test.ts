import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { pingDatabase } from "./health";

function mockClient(error: { message: string } | null) {
  const builder = {
    select: vi.fn(() => builder),
    limit: vi.fn(() => Promise.resolve({ data: [], error })),
  };
  const from = vi.fn(() => builder);
  return { client: { from } as unknown as SupabaseClient, from, builder };
}

describe("pingDatabase", () => {
  it("runs one small query on tasks", async () => {
    const { client, from, builder } = mockClient(null);
    await expect(pingDatabase(client)).resolves.toBeUndefined();
    expect(from).toHaveBeenCalledWith("tasks");
    expect(builder.select).toHaveBeenCalledWith("id");
    expect(builder.limit).toHaveBeenCalledWith(1);
  });

  it("throws when the database answers with an error", async () => {
    const { client } = mockClient({ message: "permission denied" });
    await expect(pingDatabase(client)).rejects.toThrow("permission denied");
  });
});

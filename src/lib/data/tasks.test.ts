import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createTask, deleteTask, listTasks, updateTask } from "./tasks";
import type { Task } from "./types";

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
    "order",
    "limit",
    "single",
    "maybeSingle",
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

const taskRow: Task = {
  id: "t1",
  user_id: "u1",
  title: "Renew passport",
  notes_md: null,
  quadrant: 0,
  status: "open",
  deadline: null,
  est_minutes: null,
  type: "task",
  repeats: "none",
  position: 1024,
  created_at: "2026-09-05T10:00:00Z",
  updated_at: "2026-09-05T10:00:00Z",
};

describe("listTasks", () => {
  it("returns non-archived tasks", async () => {
    const { client, from, builder } = mockClient({
      data: [taskRow],
      error: null,
    });
    const tasks = await listTasks(client);
    expect(tasks).toEqual([taskRow]);
    expect(from).toHaveBeenCalledWith("tasks");
    expect(builder.neq).toHaveBeenCalledWith("status", "archived");
  });

  it("throws the Supabase error message", async () => {
    const { client } = mockClient({
      data: null,
      error: { message: "connection refused" },
    });
    await expect(listTasks(client)).rejects.toThrow("connection refused");
  });
});

describe("createTask", () => {
  it("inserts the trimmed title positioned after the user's last task", async () => {
    const { client, builder } = mockClient({ data: taskRow, error: null });
    const task = await createTask({ title: "  Renew passport  " }, client);
    expect(builder.insert).toHaveBeenCalledWith({
      title: "Renew passport",
      position: 2048, // mock resolves the max-position lookup with taskRow
    });
    expect(task).toEqual(taskRow);
  });
});

describe("updateTask", () => {
  it("patches the task by id", async () => {
    const updated = { ...taskRow, quadrant: 1 as const };
    const { client, builder } = mockClient({ data: updated, error: null });
    const task = await updateTask("t1", { quadrant: 1 }, client);
    expect(builder.update).toHaveBeenCalledWith({ quadrant: 1 });
    expect(builder.eq).toHaveBeenCalledWith("id", "t1");
    expect(task.quadrant).toBe(1);
  });
});

describe("deleteTask", () => {
  it("deletes by id", async () => {
    const { client, builder } = mockClient({ data: null, error: null });
    await expect(deleteTask("t1", client)).resolves.toBeUndefined();
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("id", "t1");
  });
});

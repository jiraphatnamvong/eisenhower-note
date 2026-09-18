import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  createNote,
  deleteNote,
  listNotes,
  searchNotes,
  updateNote,
} from "./notes";
import type { Note } from "./types";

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

const noteRow: Note = {
  id: "n1",
  user_id: "u1",
  title: "Trip ideas",
  content_md: "- Lisbon\n- Kyoto",
  created_at: "2026-09-05T10:00:00Z",
  updated_at: "2026-09-05T10:00:00Z",
};

describe("listNotes", () => {
  it("returns notes ordered by most recently updated", async () => {
    const { client, from, builder } = mockClient({
      data: [noteRow],
      error: null,
    });
    const notes = await listNotes(client);
    expect(notes).toEqual([noteRow]);
    expect(from).toHaveBeenCalledWith("notes");
    expect(builder.order).toHaveBeenCalledWith("updated_at", {
      ascending: false,
    });
  });

  it("throws the Supabase error message", async () => {
    const { client } = mockClient({
      data: null,
      error: { message: "connection refused" },
    });
    await expect(listNotes(client)).rejects.toThrow("connection refused");
  });
});

describe("createNote", () => {
  it("inserts an empty note and returns it", async () => {
    const { client, builder } = mockClient({ data: noteRow, error: null });
    const note = await createNote(client);
    expect(builder.insert).toHaveBeenCalledWith({});
    expect(note).toEqual(noteRow);
  });
});

describe("updateNote", () => {
  it("patches the note by id", async () => {
    const updated = { ...noteRow, title: "Travel" };
    const { client, builder } = mockClient({ data: updated, error: null });
    const note = await updateNote("n1", { title: "Travel" }, client);
    expect(builder.update).toHaveBeenCalledWith({ title: "Travel" });
    expect(builder.eq).toHaveBeenCalledWith("id", "n1");
    expect(note.title).toBe("Travel");
  });
});

describe("deleteNote", () => {
  it("deletes by id", async () => {
    const { client, builder } = mockClient({ data: null, error: null });
    await expect(deleteNote("n1", client)).resolves.toBeUndefined();
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("id", "n1");
  });
});

describe("searchNotes", () => {
  it("strips PostgREST metacharacters and searches title + content", async () => {
    const { client, builder } = mockClient({ data: [noteRow], error: null });
    const notes = await searchNotes("kyoto%ideas", client);
    expect(builder.or).toHaveBeenCalledWith(
      "title.ilike.%kyoto ideas%,content_md.ilike.%kyoto ideas%",
    );
    expect(builder.limit).toHaveBeenCalledWith(20);
    expect(notes).toEqual([noteRow]);
  });

  it("returns [] for an empty query without querying", async () => {
    const { client, from } = mockClient({ data: null, error: null });
    await expect(searchNotes("  %(,)  ", client)).resolves.toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });
});

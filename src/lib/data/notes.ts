import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { Note, NotePatch } from "./types";

// The only module that talks to the `notes` table (docs/ARCHITECTURE.md
// §2). Every function accepts an optional client so tests can inject a mock;
// components go through the TanStack Query hooks in
// src/lib/hooks/use-notes.ts.

export async function listNotes(
  client: SupabaseClient = createClient(),
): Promise<Note[]> {
  const { data, error } = await client
    .from("notes")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Note[];
}

export async function createNote(
  client: SupabaseClient = createClient(),
): Promise<Note> {
  const { data, error } = await client
    .from("notes")
    .insert({})
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Note;
}

export async function updateNote(
  id: string,
  patch: NotePatch,
  client: SupabaseClient = createClient(),
): Promise<Note> {
  const { data, error } = await client
    .from("notes")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Note;
}

export async function deleteNote(
  id: string,
  client: SupabaseClient = createClient(),
): Promise<void> {
  const { error } = await client.from("notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Search over title + content (ilike; plenty fast at this scale).
 */
export async function searchNotes(
  query: string,
  client: SupabaseClient = createClient(),
): Promise<Note[]> {
  // Strip PostgREST filter metacharacters so user input can't break .or().
  const q = query.replace(/[%_,()."]/g, " ").trim();
  if (!q) return [];
  const { data, error } = await client
    .from("notes")
    .select("*")
    .or(`title.ilike.%${q}%,content_md.ilike.%${q}%`)
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []) as Note[];
}

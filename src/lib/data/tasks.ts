import type { SupabaseClient } from "@supabase/supabase-js";

import { POSITION_GAP } from "@/lib/ordering";
import { createClient } from "@/lib/supabase/client";

import type { Task, TaskPatch } from "./types";

// The only module that talks to the `tasks` table (ADR-002). Every function
// accepts an optional client so tests can inject a mock; components go
// through the TanStack Query hooks in src/lib/hooks/use-tasks.ts.

export async function listTasks(
  client: SupabaseClient = createClient(),
): Promise<Task[]> {
  const { data, error } = await client
    .from("tasks")
    .select("*")
    .neq("status", "archived")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Task[];
}

export async function createTask(
  input: { title: string },
  client: SupabaseClient = createClient(),
): Promise<Task> {
  // Append after the user's last task so new items land at the bottom of the
  // inbox (same visible order as before positions existed).
  const { data: last, error: lastError } = await client
    .from("tasks")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw new Error(lastError.message);

  const { data, error } = await client
    .from("tasks")
    .insert({
      title: input.title.trim(), // lands in inbox (quadrant 0) by default
      position: ((last?.position as number | undefined) ?? 0) + POSITION_GAP,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Task;
}

export async function updateTask(
  id: string,
  patch: TaskPatch,
  client: SupabaseClient = createClient(),
): Promise<Task> {
  const { data, error } = await client
    .from("tasks")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Task;
}

export async function deleteTask(
  id: string,
  client: SupabaseClient = createClient(),
): Promise<void> {
  const { error } = await client.from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * FR-N3: full-text search over title + notes (ilike; plenty fast at v1
 * scale). Archived tasks are excluded — they have left the user's world.
 */
export async function searchTasks(
  query: string,
  client: SupabaseClient = createClient(),
): Promise<Task[]> {
  // Strip PostgREST filter metacharacters so user input can't break .or().
  const q = query.replace(/[%_,()."]/g, " ").trim();
  if (!q) return [];
  const { data, error } = await client
    .from("tasks")
    .select("*")
    .or(`title.ilike.%${q}%,notes_md.ilike.%${q}%`)
    .neq("status", "archived")
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []) as Task[];
}

/** All tasks including archived — review analytics + full export (FR-P1). */
export async function listAllTasks(
  client: SupabaseClient = createClient(),
): Promise<Task[]> {
  const { data, error } = await client
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Task[];
}

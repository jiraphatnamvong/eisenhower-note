import { addDays } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { Block, Recurrence } from "./types";

// The only module that talks to the `scheduled_blocks` table (ADR-002).

/**
 * Blocks overlapping the week starting at `weekStart`, plus every recurring
 * block (their future occurrences are expanded client-side).
 */
export async function listBlocks(
  weekStart: Date,
  client: SupabaseClient = createClient(),
): Promise<Block[]> {
  const start = weekStart.toISOString();
  const end = addDays(weekStart, 7).toISOString();
  const { data, error } = await client
    .from("scheduled_blocks")
    .select("*")
    .or(`and(start_at.gte.${start},start_at.lt.${end}),recurrence.neq.none`)
    .order("start_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Block[];
}

export async function scheduleTask(
  taskId: string,
  start: Date,
  durationMin: number,
  recurrence: Recurrence = "none",
  client: SupabaseClient = createClient(),
): Promise<Block> {
  const { data, error } = await client
    .from("scheduled_blocks")
    .insert({
      task_id: taskId,
      start_at: start.toISOString(),
      end_at: new Date(start.getTime() + durationMin * 60_000).toISOString(),
      recurrence,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Block;
}

export async function moveBlock(
  id: string,
  start: Date,
  end: Date,
  client: SupabaseClient = createClient(),
): Promise<Block> {
  const { data, error } = await client
    .from("scheduled_blocks")
    .update({ start_at: start.toISOString(), end_at: end.toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Block;
}

/** Removes the block but keeps the task (FR-C4). */
export async function unlinkBlock(
  id: string,
  client: SupabaseClient = createClient(),
): Promise<void> {
  const { error } = await client.from("scheduled_blocks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** All blocks linked to one task (any week), oldest first — task sheet list. */
export async function listTaskBlocks(
  taskId: string,
  client: SupabaseClient = createClient(),
): Promise<Block[]> {
  const { data, error } = await client
    .from("scheduled_blocks")
    .select("*")
    .eq("task_id", taskId)
    .order("start_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Block[];
}

/** Ends/starts projection of a recurring series without deleting history. */
export async function setBlockRecurrence(
  id: string,
  recurrence: Recurrence,
  client: SupabaseClient = createClient(),
): Promise<Block> {
  const { data, error } = await client
    .from("scheduled_blocks")
    .update({ recurrence })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Block;
}

/** Every block the user has — full export (FR-P1) and review trend. */
export async function listAllBlocks(
  client: SupabaseClient = createClient(),
): Promise<Block[]> {
  const { data, error } = await client
    .from("scheduled_blocks")
    .select("*")
    .order("start_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Block[];
}

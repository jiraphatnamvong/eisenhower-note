import { format } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { TaskCompletion } from "./types";

// Per-day check-off log for routines. The only module that talks to the
// `task_completions` table (docs/ARCHITECTURE.md §2).

/** Completions with occurrence_date in [rangeStart, rangeEnd). */
export async function listCompletions(
  rangeStart: Date,
  rangeEnd: Date,
  client: SupabaseClient = createClient(),
): Promise<TaskCompletion[]> {
  const { data, error } = await client
    .from("task_completions")
    .select("*")
    .gte("occurrence_date", format(rangeStart, "yyyy-MM-dd"))
    .lt("occurrence_date", format(rangeEnd, "yyyy-MM-dd"))
    .order("occurrence_date", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as TaskCompletion[];
}

/** Idempotent: the (task_id, occurrence_date) uniqueness makes repeats no-ops. */
export async function completeOccurrence(
  taskId: string,
  occurrenceDate: string,
  client: SupabaseClient = createClient(),
): Promise<TaskCompletion> {
  const { data, error } = await client
    .from("task_completions")
    .upsert(
      { task_id: taskId, occurrence_date: occurrenceDate },
      { onConflict: "task_id,occurrence_date" },
    )
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as TaskCompletion;
}

export async function uncompleteOccurrence(
  taskId: string,
  occurrenceDate: string,
  client: SupabaseClient = createClient(),
): Promise<void> {
  const { error } = await client
    .from("task_completions")
    .delete()
    .eq("task_id", taskId)
    .eq("occurrence_date", occurrenceDate);
  if (error) throw new Error(error.message);
}

/** Every check-off row — for the full export. */
export async function listAllCompletions(
  client: SupabaseClient = createClient(),
): Promise<TaskCompletion[]> {
  const { data, error } = await client
    .from("task_completions")
    .select("*")
    .order("occurrence_date", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as TaskCompletion[];
}

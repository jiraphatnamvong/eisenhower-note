import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";
import {
  buildExportPayload,
  buildIcs,
  buildMarkdown,
  type ImportResult,
} from "@/lib/export";

import { listAllBlocks } from "./blocks";
import { listAllCompletions } from "./completions";
import { listNotes } from "./notes";
import { listAllTasks } from "./tasks";

// Export and import (docs/SPEC.md §10). Pure builders are in src/lib/export.ts.

async function gather(client: SupabaseClient) {
  const [tasks, blocks, completions, notes] = await Promise.all([
    listAllTasks(client),
    listAllBlocks(client),
    listAllCompletions(client),
    listNotes(client),
  ]);
  return { tasks, blocks, completions, notes };
}

export async function exportJson(): Promise<Blob> {
  const client = createClient();
  const { tasks, blocks, completions, notes } = await gather(client);
  const payload = buildExportPayload(tasks, blocks, completions, notes);
  return new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
}

export async function exportMarkdown(): Promise<Blob> {
  const client = createClient();
  const { tasks, blocks, notes } = await gather(client);
  return new Blob([buildMarkdown(tasks, blocks, notes)], {
    type: "text/markdown",
  });
}

export async function exportIcs(): Promise<Blob> {
  const client = createClient();
  const { tasks, blocks } = await gather(client);
  const tasksById = new Map(tasks.map((t) => [t.id, t]));
  return new Blob([buildIcs(blocks, tasksById)], { type: "text/calendar" });
}

/**
 * Restore from a JSON export (FR-P1): idempotent upserts for the current
 * user. `user_id` columns are stripped so rows re-attach to the importer's
 * account via the `auth.uid()` column defaults.
 */
/**
 * Restore a JSON backup (version 1 or 2): adds every row that isn't in the
 * account yet and never changes rows that are. Runs in the database
 * (`import_backup`) as one transaction, so it's all or nothing.
 */
export async function importJson(
  text: string,
  client: SupabaseClient = createClient(),
): Promise<ImportResult> {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a JSON backup.");
  }
  const { version, tasks } = (payload ?? {}) as Record<string, unknown>;
  if ((version !== 1 && version !== 2) || !Array.isArray(tasks)) {
    throw new Error("Not an Eisenhower Note export file.");
  }

  const { data, error } = await client.rpc("import_backup", { payload });
  if (error) throw new Error(`Import failed: ${error.message}`);
  return data as ImportResult;
}

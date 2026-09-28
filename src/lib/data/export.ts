import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";
import {
  buildExportPayload,
  buildIcs,
  buildMarkdown,
  type ExportPayload,
} from "@/lib/export";

import { listAllBlocks } from "./blocks";
import { listAllCompletions } from "./completions";
import { listNotes } from "./notes";
import { listTags } from "./tags";
import { listAllTasks } from "./tasks";

// docs/ARCHITECTURE.md §6 export contract. Pure builders are in src/lib/export.ts.

async function gather(client: SupabaseClient) {
  const [tasks, blocks, completions, tags, notes] = await Promise.all([
    listAllTasks(client),
    listAllBlocks(client),
    listAllCompletions(client),
    listTags(client),
    listNotes(client),
  ]);
  return { tasks, blocks, completions, tags, notes };
}

export async function exportJson(): Promise<Blob> {
  const client = createClient();
  const { tasks, blocks, completions, tags, notes } = await gather(client);
  const payload = buildExportPayload(tasks, blocks, completions, tags, notes);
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
export async function importJson(text: string): Promise<void> {
  const payload = JSON.parse(text) as ExportPayload;
  if (payload.version !== 1 || !Array.isArray(payload.tasks)) {
    throw new Error("Not an Eisenhower Note export file.");
  }

  const client = createClient();
  const strip = <T extends { user_id: string }>(row: T) => {
    const rest = { ...row } as Record<string, unknown>;
    delete rest.user_id;
    return rest;
  };

  // Parents first (FK order): tags and tasks, then dependent rows. Notes
  // have no FK to other tables and can upsert anywhere.
  const jobs: [string, Record<string, unknown>[]][] = [
    ["tags", (payload.tags ?? []).map(strip)],
    // Archive was retired in v1.2: archived tasks come back as done.
    [
      "tasks",
      payload.tasks.map((task) => {
        const row = strip(task);
        if (row.status === "archived") row.status = "done";
        return row;
      }),
    ],
    ["notes", (payload.notes ?? []).map(strip)],
    ["scheduled_blocks", (payload.scheduled_blocks ?? []).map(strip)],
    ["task_completions", (payload.task_completions ?? []).map(strip)],
  ];
  for (const [table, rows] of jobs) {
    if (rows.length === 0) continue;
    const { error } = await client.from(table).upsert(rows);
    if (error) throw new Error(`Import failed at ${table}: ${error.message}`);
  }
}

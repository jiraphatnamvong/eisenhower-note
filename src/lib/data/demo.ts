import type { SupabaseClient } from "@supabase/supabase-js";

import type { DemoBackup } from "@/lib/demo";

// Guest demo data (docs/SPEC.md §11). The sample workspace itself is built in
// src/lib/demo.ts; these are the two database calls around it.

/**
 * Loads the sample workspace into the signed-in guest's account through
 * `import_backup`, the same all-or-nothing path as restoring a backup.
 * The caller passes its server client: the guest exists only in its cookies.
 */
export async function seedDemoWorkspace(
  backup: DemoBackup,
  client: SupabaseClient,
): Promise<void> {
  const { error } = await client.rpc("import_backup", { payload: backup });
  if (error) throw new Error(error.message);
}

/**
 * Deletes guest accounts older than the demo's lifetime, with everything in
 * them (`purge_stale_guests`). Returns how many went. Called by the daily
 * cron with the anon client.
 */
export async function purgeStaleGuests(
  client: SupabaseClient,
): Promise<number> {
  const { data, error } = await client.rpc("purge_stale_guests");
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}

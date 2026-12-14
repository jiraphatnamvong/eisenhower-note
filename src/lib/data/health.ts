import type { SupabaseClient } from "@supabase/supabase-js";

import { createAnonClient } from "@/lib/supabase/anon";

/**
 * Runs one cheap query so Supabase sees database activity. The Free plan
 * pauses a project after about a week without any; the daily Vercel cron
 * (vercel.json → /api/keep-alive) calls this to prevent that.
 *
 * As `anon`, Row Level Security returns no rows, but Postgres still runs the
 * query, and that is what counts. Throws if the database answers with an
 * error, so the cron run shows up as failed in Vercel's logs.
 */
export async function pingDatabase(
  client: SupabaseClient = createAnonClient(),
): Promise<void> {
  const { error } = await client.from("tasks").select("id").limit(1);
  if (error) throw new Error(error.message);
}

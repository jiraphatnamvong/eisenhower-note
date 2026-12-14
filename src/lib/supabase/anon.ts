import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

/**
 * Server-side client with no user session, for requests that come from a
 * machine rather than a signed-in user (the keep-alive cron). It acts as the
 * `anon` role, so Row Level Security hides every user's rows.
 */
export function createAnonClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

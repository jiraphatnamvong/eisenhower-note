export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * True for the local stack that `npm run db:start` runs in Docker
 * (http://127.0.0.1:54321). It is plain http, unlike a hosted project.
 */
export function isLocalSupabaseUrl(url: string): boolean {
  return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(url);
}

/**
 * False while `.env.local` still holds the placeholder values shipped with
 * the repo. The app renders in a graceful "not connected" state in that case
 * instead of crashing on network calls to a non-existent project.
 */
export function isSupabaseConfigured(): boolean {
  return (
    (SUPABASE_URL.startsWith("https://") || isLocalSupabaseUrl(SUPABASE_URL)) &&
    !SUPABASE_URL.includes("placeholder") &&
    !SUPABASE_URL.includes("your-project-ref") &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes("placeholder")
  );
}

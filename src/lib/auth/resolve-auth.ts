import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/** Why the shell renders without live data: missing config or no connection. */
export type AuthNotice = "not-configured" | "connection-error" | null;

export type AuthResolution =
  | {
      kind: "authed";
      userEmail: string | null;
      /** Signed in through "Try the demo" (an anonymous user). */
      isGuest: boolean;
    }
  | { kind: "notice"; notice: Exclude<AuthNotice, null> }
  | { kind: "redirect" };

/**
 * Shared guard for authed routes (server components only). Definitive
 * sign-out → "redirect"; unreachable Supabase → render the shell with a
 * visible connection state instead of crashing.
 */
export async function resolveAuth(): Promise<AuthResolution> {
  if (!isSupabaseConfigured()) {
    return { kind: "notice", notice: "not-configured" };
  }

  const supabase = await createClient();

  let signedIn = false;
  let userEmail: string | null = null;
  let isGuest = false;
  let errorName: string | null = null;
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    signedIn = user !== null;
    userEmail = user?.email ?? null;
    isGuest = user?.is_anonymous === true;
    errorName = error?.name ?? null;
  } catch {
    errorName = "AuthRetryableFetchError";
  }

  if (signedIn) return { kind: "authed", userEmail, isGuest };
  if (!errorName || errorName === "AuthSessionMissingError") {
    return { kind: "redirect" };
  }
  return { kind: "notice", notice: "connection-error" };
}

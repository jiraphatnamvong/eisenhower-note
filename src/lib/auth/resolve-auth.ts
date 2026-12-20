import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { checkSession } from "./session-state";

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
 * Shared guard for authed routes (server components only). Signed out,
 * or a session Supabase rejected → "redirect"; unreachable Supabase →
 * render the shell with a visible connection state instead of crashing.
 */
export async function resolveAuth(): Promise<AuthResolution> {
  if (!isSupabaseConfigured()) {
    return { kind: "notice", notice: "not-configured" };
  }

  const { state, user } = await checkSession(await createClient());

  if (state === "signed-in") {
    return {
      kind: "authed",
      userEmail: user?.email ?? null,
      isGuest: user?.is_anonymous === true,
    };
  }
  if (state === "signed-out") return { kind: "redirect" };
  return { kind: "notice", notice: "connection-error" };
}

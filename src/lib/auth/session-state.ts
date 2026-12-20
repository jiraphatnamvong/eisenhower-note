import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * - "signed-in": Supabase confirmed the user.
 * - "signed-out": no session, or one Supabase rejected.
 * - "unknown": Supabase may be unreachable, so nobody can tell.
 */
export type SessionState = "signed-in" | "signed-out" | "unknown";

export type SessionCheck = {
  state: SessionState;
  user: User | null;
  /** Signed out because Supabase turned the session's cookies down: the
   *  caller that can write cookies should clear them. */
  rejected: boolean;
};

/** The fields of an AuthError this decision reads (matched by name, so it
 *  works on any copy of the error class, and on plain test doubles). */
type AuthErrorLike = { name?: string; status?: number } | null | undefined;

/**
 * What a `getUser()` result says about the visitor. Only a network failure,
 * a 5xx or a rate limit (429) is "unknown": then a page shows a connection
 * notice instead of guessing. A session Supabase rejects with a 4xx (an
 * expired or revoked refresh token, a deleted user, such as a guest removed
 * by the 7-day clean-up) is "signed-out": treating it as "unknown" left the
 * visitor on a page that could never load.
 */
export function classifySession(
  user: User | null,
  error: AuthErrorLike,
): SessionCheck {
  if (user) return { state: "signed-in", user, rejected: false };
  if (!error || error.name === "AuthSessionMissingError") {
    return { state: "signed-out", user: null, rejected: false };
  }
  const status = error.status ?? 0;
  if (
    error.name === "AuthApiError" &&
    status >= 400 &&
    status < 500 &&
    status !== 429
  ) {
    return { state: "signed-out", user: null, rejected: true };
  }
  return { state: "unknown", user: null, rejected: false };
}

/** `getUser()` read through {@link classifySession}; a thrown error (fetch
 *  failed) is "unknown". */
export async function checkSession(
  supabase: SupabaseClient,
): Promise<SessionCheck> {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    return classifySession(user, error);
  } catch {
    return { state: "unknown", user: null, rejected: false };
  }
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { checkSession } from "@/lib/auth/session-state";

import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

/**
 * Refreshes the Supabase auth session cookies on every request (the piece
 * that used to live in middleware.ts — renamed to proxy in Next.js 16).
 * Redirect-based route protection lives in the pages themselves, so a
 * network failure here never blocks navigation, and nothing here decides
 * which page a URL shows. "/" (the homepage) doesn't run this at all: see
 * the matcher in src/proxy.ts.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // A session Supabase turned down (expired, revoked, deleted user) is
  // dropped here, so its cookies stop coming back on every request; the
  // page's own guard then sends the visitor to /login. When Supabase may
  // be unreachable the request goes on untouched.
  const { rejected } = await checkSession(supabase);
  if (rejected) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  }

  return response;
}

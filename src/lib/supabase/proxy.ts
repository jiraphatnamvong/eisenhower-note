import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

/**
 * Refreshes the Supabase auth session cookies on every request (the piece
 * that used to live in middleware.ts — renamed to proxy in Next.js 16).
 * Redirect-based route protection lives in the pages themselves, so a
 * network failure here never blocks navigation. The one routing decision
 * made here: a signed-out "/" shows the homepage (/welcome).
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

  let signedOut = false;
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    // Only a definite "no session" counts; an auth error that may be a
    // network problem leaves the request alone.
    signedOut = !user && (!error || error.name === "AuthSessionMissingError");
  } catch {
    // Unreachable Supabase (e.g. placeholder credentials): keep going.
  }

  // Signed-out visitors to "/" see the public homepage at the same URL;
  // signed-in users get the Matrix as before.
  if (signedOut && request.nextUrl.pathname === "/") {
    const home = NextResponse.rewrite(new URL("/welcome", request.url), {
      request,
    });
    response.cookies.getAll().forEach((cookie) => home.cookies.set(cookie));
    return home;
  }

  return response;
}

"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Whether this browser holds a Supabase session, read after the page has
 * loaded (false until then, and when Supabase isn't configured). It is a
 * hint for public pages, not a guard: the session is read from the cookie
 * without asking Supabase, and the workspace's own guard has the last word.
 */
export function useHasSession(configured: boolean): boolean {
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let live = true;
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (live) setHasSession(data.session !== null);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [configured]);

  return hasSession;
}

import { NextResponse, type NextRequest } from "next/server";

import { isAuthorizedCronRequest } from "@/lib/cron";
import { purgeStaleGuests } from "@/lib/data/demo";
import { pingDatabase } from "@/lib/data/health";
import { createAnonClient } from "@/lib/supabase/anon";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Daily keep-alive, called by Vercel Cron (schedule in vercel.json). It runs
 * one cheap query so the Free-plan Supabase project is never paused for
 * inactivity, then deletes guest demo accounts past their 7 days. Only
 * requests that carry CRON_SECRET are served.
 */
export async function GET(request: NextRequest) {
  if (
    !isAuthorizedCronRequest(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  if (!isSupabaseConfigured()) {
    return json({ ok: false, error: "supabase not configured" }, 503);
  }

  const client = createAnonClient();
  try {
    await pingDatabase(client);
  } catch (error) {
    console.error("keep-alive: database ping failed", error);
    return json({ ok: false, error: "database ping failed" }, 500);
  }

  // The ping already kept the project awake; a failed clean-up only waits
  // for tomorrow's run, so it's logged rather than failing the request.
  let guestsRemoved: number | null = null;
  try {
    guestsRemoved = await purgeStaleGuests(client);
  } catch (error) {
    console.error("keep-alive: guest clean-up failed", error);
  }
  return json({ ok: true, guestsRemoved }, 200);
}

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

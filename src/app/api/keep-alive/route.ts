import { NextResponse, type NextRequest } from "next/server";

import { isAuthorizedCronRequest } from "@/lib/cron";
import { pingDatabase } from "@/lib/data/health";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Daily keep-alive, called by Vercel Cron (schedule in vercel.json). It runs
 * one cheap query so the Free-plan Supabase project is never paused for
 * inactivity. Only requests that carry CRON_SECRET are served.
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

  try {
    await pingDatabase();
    return json({ ok: true }, 200);
  } catch (error) {
    console.error("keep-alive: database ping failed", error);
    return json({ ok: false, error: "database ping failed" }, 500);
  }
}

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

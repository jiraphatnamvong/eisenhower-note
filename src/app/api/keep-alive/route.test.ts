// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const pingDatabase = vi.fn();
const isSupabaseConfigured = vi.fn();

vi.mock("@/lib/data/health", () => ({ pingDatabase }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured }));

const { GET } = await import("./route");

const SECRET = "test-cron-secret-123456";

function request(authorization?: string) {
  return new NextRequest("http://localhost/api/keep-alive", {
    headers: authorization ? { authorization } : {},
  });
}

describe("GET /api/keep-alive", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
    isSupabaseConfigured.mockReturnValue(true);
    pingDatabase.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("pings the database when the cron secret matches", async () => {
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(pingDatabase).toHaveBeenCalledTimes(1);
  });

  it("refuses a request without the secret and does not query", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("Bearer wrong"))).status).toBe(401);
    expect(pingDatabase).not.toHaveBeenCalled();
  });

  it("refuses every request when CRON_SECRET is not set", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(request("Bearer "))).status).toBe(401);
    expect(pingDatabase).not.toHaveBeenCalled();
  });

  it("reports 503 when Supabase is not configured", async () => {
    isSupabaseConfigured.mockReturnValue(false);
    expect((await GET(request(`Bearer ${SECRET}`))).status).toBe(503);
    expect(pingDatabase).not.toHaveBeenCalled();
  });

  it("reports 500 when the ping fails", async () => {
    pingDatabase.mockRejectedValue(new Error("connection refused"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      ok: false,
      error: "database ping failed",
    });
  });
});

// @vitest-environment node
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const signOut = vi.fn().mockResolvedValue({ error: null });
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser, signOut } }),
}));
vi.mock("./config", () => ({
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_ANON_KEY: "anon",
}));

const { updateSession } = await import("./proxy");
const { config } = await import("@/proxy");
const { default: nextConfig } = await import("../../../next.config");

const request = (path: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"));
const rewrittenTo = (res: Response) => res.headers.get("x-middleware-rewrite");

describe("updateSession", () => {
  afterEach(() => vi.clearAllMocks());

  it("never changes which page a URL shows", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthSessionMissingError" },
    });
    expect(rewrittenTo(await updateSession(request("/matrix")))).toBeNull();
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    expect(rewrittenTo(await updateSession(request("/matrix")))).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("drops a session Supabase rejected", async () => {
    // A guest removed by the 7-day clean-up: the cookie names a deleted user.
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthApiError", status: 403 },
    });
    await updateSession(request("/matrix"));
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session when Supabase is only unreachable", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthApiError", status: 503 },
    });
    await updateSession(request("/matrix"));
    getUser.mockRejectedValue(new Error("fetch failed"));
    await updateSession(request("/matrix"));
    expect(signOut).not.toHaveBeenCalled();
  });
});

describe("proxy matcher", () => {
  const runsOn = (url: string) =>
    unstable_doesMiddlewareMatch({ config, nextConfig, url });

  it("skips the homepage, so it is served static", () => {
    expect(runsOn("/")).toBe(false);
  });

  it("runs on every other page", () => {
    for (const url of ["/matrix", "/notes/abc", "/login", "/signup", "/demo"]) {
      expect(runsOn(url)).toBe(true);
    }
  });

  it("skips static files and images", () => {
    for (const url of ["/_next/static/chunk.js", "/icon.svg", "/og.png"]) {
      expect(runsOn(url)).toBe(false);
    }
  });
});

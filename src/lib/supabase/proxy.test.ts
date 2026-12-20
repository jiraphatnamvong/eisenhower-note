// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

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

const request = (path: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"));
const rewrittenTo = (res: Response) => res.headers.get("x-middleware-rewrite");

const NO_SESSION = {
  data: { user: null },
  error: { name: "AuthSessionMissingError" },
};

describe("updateSession", () => {
  afterEach(() => vi.clearAllMocks());

  it("shows the homepage to a signed-out visitor at /", async () => {
    getUser.mockResolvedValue(NO_SESSION);
    expect(rewrittenTo(await updateSession(request("/")))).toBe(
      "http://localhost:3000/welcome",
    );
  });

  it("leaves other signed-out pages to their own redirect", async () => {
    getUser.mockResolvedValue(NO_SESSION);
    expect(rewrittenTo(await updateSession(request("/calendar")))).toBeNull();
  });

  it("gives a signed-in user the Matrix at /", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    expect(rewrittenTo(await updateSession(request("/")))).toBeNull();
  });

  it("doesn't guess when Supabase can't be reached", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthRetryableFetchError" },
    });
    expect(rewrittenTo(await updateSession(request("/")))).toBeNull();
    getUser.mockRejectedValue(new Error("fetch failed"));
    expect(rewrittenTo(await updateSession(request("/")))).toBeNull();
  });

  it("drops a session Supabase rejected and shows the homepage", async () => {
    // A guest removed by the 7-day clean-up: the cookie names a deleted user.
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthApiError", status: 403 },
    });
    const res = await updateSession(request("/"));
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(rewrittenTo(res)).toBe("http://localhost:3000/welcome");
  });

  it("keeps the session when Supabase is only unreachable", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthApiError", status: 503 },
    });
    await updateSession(request("/"));
    expect(signOut).not.toHaveBeenCalled();
  });
});

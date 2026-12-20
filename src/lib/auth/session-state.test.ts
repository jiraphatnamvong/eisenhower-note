import type { SupabaseClient, User } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { checkSession, classifySession } from "./session-state";

const user = { id: "u1" } as User;
const apiError = (status: number) => ({ name: "AuthApiError", status });

describe("classifySession", () => {
  it("a confirmed user is signed in", () => {
    expect(classifySession(user, null)).toEqual({
      state: "signed-in",
      user,
      rejected: false,
    });
  });

  it("no session is signed out, with nothing to clear", () => {
    for (const error of [null, { name: "AuthSessionMissingError" }]) {
      expect(classifySession(null, error)).toEqual({
        state: "signed-out",
        user: null,
        rejected: false,
      });
    }
  });

  it("a session Supabase rejects (4xx) is signed out and cleared", () => {
    // 400: refresh token not found / revoked; 403: user deleted (a purged
    // guest) or session ended elsewhere.
    for (const status of [400, 401, 403, 404]) {
      expect(classifySession(null, apiError(status))).toEqual({
        state: "signed-out",
        user: null,
        rejected: true,
      });
    }
  });

  it("doesn't guess when Supabase may be down or busy", () => {
    for (const error of [
      { name: "AuthRetryableFetchError", status: 0 },
      apiError(429),
      apiError(500),
      apiError(503),
      { name: "AuthApiError" },
    ]) {
      expect(classifySession(null, error).state).toBe("unknown");
    }
  });
});

describe("checkSession", () => {
  const client = (getUser: () => Promise<unknown>) =>
    ({ auth: { getUser } }) as unknown as SupabaseClient;

  it("reads getUser()", async () => {
    const check = await checkSession(
      client(async () => ({ data: { user }, error: null })),
    );
    expect(check.state).toBe("signed-in");
  });

  it("a thrown fetch failure is unknown", async () => {
    const check = await checkSession(
      client(async () => {
        throw new Error("fetch failed");
      }),
    );
    expect(check.state).toBe("unknown");
  });
});

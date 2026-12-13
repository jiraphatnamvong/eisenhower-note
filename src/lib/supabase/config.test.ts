import { describe, expect, it } from "vitest";

import { isLocalSupabaseUrl } from "./config";

// The e2e guard in playwright.config.ts relies on this: anything it accepts
// is a database the tests may wipe.
describe("isLocalSupabaseUrl", () => {
  it.each([
    "http://127.0.0.1:54321",
    "http://127.0.0.1:54321/",
    "http://localhost:54321",
    "http://localhost",
  ])("accepts the local stack %s", (url) => {
    expect(isLocalSupabaseUrl(url)).toBe(true);
  });

  it.each([
    "https://aslteupqdgszguqwdslx.supabase.co",
    "https://tkjrroiikhdrueftkrqu.supabase.co",
    "http://127.0.0.1.evil.example:54321",
    "http://localhost.example.com",
    "http://localhost:54321@evil.example",
    "https://127.0.0.1:54321",
    "http://127.0.0.1:54321/../x",
    "",
  ])("rejects %s", (url) => {
    expect(isLocalSupabaseUrl(url)).toBe(false);
  });
});

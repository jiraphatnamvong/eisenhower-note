import { describe, expect, it } from "vitest";

import { noteHref, ROUTES } from "./routes";

describe("routes", () => {
  it("keeps the homepage at / and the workspace at /matrix", () => {
    expect(ROUTES.home).toBe("/");
    expect(ROUTES.matrix).toBe("/matrix");
  });

  it("gives each note its own path", () => {
    expect(noteHref("3f2a")).toBe("/notes/3f2a");
    // Never breaks out of /notes/, whatever the id holds.
    expect(noteHref("a/b?c")).toBe("/notes/a%2Fb%3Fc");
  });
});

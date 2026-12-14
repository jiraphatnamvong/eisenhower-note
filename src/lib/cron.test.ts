// @vitest-environment node
import { describe, expect, it } from "vitest";

import { isAuthorizedCronRequest } from "./cron";

describe("isAuthorizedCronRequest", () => {
  const secret = "s3cretValue1234567";

  it("accepts the exact Bearer header", () => {
    expect(isAuthorizedCronRequest(`Bearer ${secret}`, secret)).toBe(true);
  });

  it("refuses a wrong, missing, or differently shaped header", () => {
    expect(isAuthorizedCronRequest("Bearer nope", secret)).toBe(false);
    expect(isAuthorizedCronRequest(null, secret)).toBe(false);
    expect(isAuthorizedCronRequest(secret, secret)).toBe(false);
    expect(isAuthorizedCronRequest(`bearer ${secret}`, secret)).toBe(false);
    expect(isAuthorizedCronRequest(`Bearer ${secret} `, secret)).toBe(false);
  });

  it("refuses everything when no secret is configured", () => {
    expect(isAuthorizedCronRequest("Bearer undefined", undefined)).toBe(false);
    expect(isAuthorizedCronRequest("Bearer ", "")).toBe(false);
  });
});

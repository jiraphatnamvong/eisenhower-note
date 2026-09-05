import { describe, expect, it } from "vitest";

import { overloadWarning, Q1_OVERLOAD_THRESHOLD } from "./quadrants";

describe("overloadWarning (FR-M6)", () => {
  it("is silent at or below the threshold", () => {
    expect(overloadWarning(1, Q1_OVERLOAD_THRESHOLD)).toBeNull();
    expect(overloadWarning(1, 0)).toBeNull();
  });

  it("warns when Q1 exceeds the threshold", () => {
    expect(overloadWarning(1, Q1_OVERLOAD_THRESHOLD + 1)).toBe(
      `Q1 has ${Q1_OVERLOAD_THRESHOLD + 1} tasks — schedule, delegate, or delete some?`,
    );
  });

  it("never warns for other quadrants", () => {
    for (const q of [0, 2, 3, 4] as const) {
      expect(overloadWarning(q, 99)).toBeNull();
    }
  });
});

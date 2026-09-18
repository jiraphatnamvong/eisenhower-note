import { describe, expect, it } from "vitest";

import { useUIStore } from "./ui";

describe("UI store", () => {
  it("opens and closes the task panel", () => {
    useUIStore.getState().openTask("t1");
    expect(useUIStore.getState().selectedTaskId).toBe("t1");
    useUIStore.getState().closeTask();
    expect(useUIStore.getState().selectedTaskId).toBeNull();
  });

  it("requestQuickAddFocus bumps the token", () => {
    const store = useUIStore.getState();
    const before = useUIStore.getState().quickAddFocusToken;
    store.requestQuickAddFocus();
    expect(useUIStore.getState().quickAddFocusToken).toBe(before + 1);
  });
});

import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/data/types";

import { POSITION_GAP, computeDropPosition, positionBetween } from "./ordering";

function task(id: string, position: number): Task {
  return { id, position } as Task;
}

describe("positionBetween", () => {
  it("averages two neighbours", () => {
    expect(positionBetween(1024, 2048)).toBe(1536);
  });

  it("goes before the first card", () => {
    expect(positionBetween(null, 1024)).toBe(0);
  });

  it("goes after the last card", () => {
    expect(positionBetween(2048, null)).toBe(2048 + POSITION_GAP);
  });

  it("handles an empty list", () => {
    expect(positionBetween(null, null)).toBe(POSITION_GAP);
  });
});

describe("computeDropPosition", () => {
  const list = [task("a", 1024), task("b", 2048), task("c", 3072)];

  it("appends at the end when overId is null", () => {
    expect(computeDropPosition(list, "x", null)).toBe(3072 + POSITION_GAP);
  });

  it("inserts before a card when arriving from another quadrant", () => {
    expect(computeDropPosition(list, "x", "c")).toBe(2560);
    expect(computeDropPosition(list, "x", "a")).toBe(0);
  });

  it("lands after the over card when moving down", () => {
    // Dragging a down onto b: a ends up between b and c (arrayMove semantics).
    expect(computeDropPosition(list, "a", "b")).toBe(2560);
    // Onto the last card: a moves to the end.
    expect(computeDropPosition(list, "a", "c")).toBe(3072 + POSITION_GAP);
  });

  it("lands before the over card when moving up", () => {
    // Dragging c up onto a: c ends up before a.
    expect(computeDropPosition(list, "c", "a")).toBe(0);
  });

  it("appends when the over card is not in the list", () => {
    expect(computeDropPosition(list, "x", "missing")).toBe(3072 + POSITION_GAP);
  });

  it("keeps the dragged card's position in a single-card quadrant", () => {
    expect(computeDropPosition([task("a", 1024)], "a", null)).toBe(1024);
  });

  it("starts a fresh list in an empty quadrant", () => {
    expect(computeDropPosition([], "x", null)).toBe(POSITION_GAP);
  });
});

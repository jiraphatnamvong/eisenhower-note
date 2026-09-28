import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/data/types";

import {
  POSITION_GAP,
  applyDragPreview,
  computeDropPosition,
  positionBetween,
} from "./ordering";

function task(id: string, position: number): Task {
  return { id, position } as Task;
}

describe("positionBetween", () => {
  it("averages two neighbours", () => {
    expect(positionBetween(1024, 2048)).toBe(1536);
  });

  it("goes before the first row", () => {
    expect(positionBetween(null, 1024)).toBe(0);
  });

  it("goes after the last row", () => {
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

  it("inserts before a row when arriving from another quadrant", () => {
    expect(computeDropPosition(list, "x", "c")).toBe(2560);
    expect(computeDropPosition(list, "x", "a")).toBe(0);
  });

  it("lands after the over row when moving down", () => {
    // Dragging a down onto b: a ends up between b and c (arrayMove semantics).
    expect(computeDropPosition(list, "a", "b")).toBe(2560);
    // Onto the last row: a moves to the end.
    expect(computeDropPosition(list, "a", "c")).toBe(3072 + POSITION_GAP);
  });

  it("lands before the over row when moving up", () => {
    // Dragging c up onto a: c ends up before a.
    expect(computeDropPosition(list, "c", "a")).toBe(0);
  });

  it("appends when the over row is not in the list", () => {
    expect(computeDropPosition(list, "x", "missing")).toBe(3072 + POSITION_GAP);
  });

  it("keeps the dragged row's position in a single-row quadrant", () => {
    expect(computeDropPosition([task("a", 1024)], "a", null)).toBe(1024);
  });

  it("starts a fresh list in an empty quadrant", () => {
    expect(computeDropPosition([], "x", null)).toBe(POSITION_GAP);
  });
});

describe("applyDragPreview", () => {
  const tasks = [
    { ...task("a", 1024), quadrant: 0 as const },
    { ...task("b", 1024), quadrant: 2 as const },
  ];

  it("leaves tasks alone when nothing is being dragged", () => {
    expect(applyDragPreview(tasks, null)).toBe(tasks);
  });

  it("shows the dragged task in its preview quadrant and position", () => {
    const shown = applyDragPreview(tasks, {
      taskId: "a",
      quadrant: 2,
      position: 512,
    });
    expect(shown.map((t) => [t.id, t.quadrant, t.position])).toEqual([
      ["a", 2, 512],
      ["b", 2, 1024],
    ]);
    // The cached tasks themselves are untouched.
    expect(tasks[0].quadrant).toBe(0);
  });

  it("previews landing before the row it's over in another list", () => {
    const target = [
      { ...task("b", 1024), quadrant: 2 as const },
      { ...task("c", 2048), quadrant: 2 as const },
    ];
    // The dragged row isn't in the target list yet: it goes before "c".
    expect(computeDropPosition(target, "a", "c")).toBe(1536);
    // Over the list itself (no row): at the end.
    expect(computeDropPosition(target, "a", null)).toBe(3072);
  });
});

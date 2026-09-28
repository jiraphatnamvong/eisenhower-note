"use client";

import { createContext, useContext } from "react";

import type { DragPreview } from "@/lib/ordering";

/**
 * Where the task being dragged is shown right now, when a drag has carried
 * it into another board (MatrixScreen sets it, MatrixLayout draws with it).
 * null when nothing is being dragged across boards.
 */
export const DragPreviewContext = createContext<DragPreview | null>(null);

export function useDragPreview(): DragPreview | null {
  return useContext(DragPreviewContext);
}

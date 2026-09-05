"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import { listTaskBlocks, setBlockRecurrence, unlinkBlock } from "@/lib/data";
import type { Task } from "@/lib/data";

import { blockKeys } from "./use-blocks";

/**
 * D11: after a one-off task is marked done/archived, surface any blocks that
 * would still project into the future and offer an explicit one-click
 * removal. Blocks are never removed silently.
 */
export function useFutureBlocksToast() {
  const queryClient = useQueryClient();

  return useCallback(
    async (task: Task) => {
      if (task.type === "routine") return;

      const blocks = await listTaskBlocks(task.id).catch(() => []);
      const now = new Date();
      // Future one-off blocks, plus recurring series still projecting.
      const future = blocks.filter(
        (b) => new Date(b.start_at) > now || b.recurrence !== "none",
      );
      if (future.length === 0) return;

      toast(`“${task.title}” still has scheduled time coming up.`, {
        action: {
          label: "Remove future blocks",
          onClick: async () => {
            for (const block of future) {
              if (new Date(block.start_at) > now) {
                await unlinkBlock(block.id);
              } else {
                // Past-started recurring series: stop projecting, keep history.
                await setBlockRecurrence(block.id, "none");
              }
            }
            await queryClient.invalidateQueries({ queryKey: blockKeys.all });
          },
        },
      });
    },
    [queryClient],
  );
}

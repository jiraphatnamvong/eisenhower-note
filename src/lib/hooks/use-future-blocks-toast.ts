"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import { listTaskBlocks, scheduleTask, unlinkBlock } from "@/lib/data";
import type { Task } from "@/lib/data";
import { isRoutine } from "@/lib/routines";
import {
  blockDurationMinutes,
  endedSeries,
  futureBlocks,
  resumeStart,
} from "@/lib/series";

import { blockKeys } from "./use-blocks";

/**
 * After a one-off task is marked done, offer to remove its slots that haven't
 * started yet. Series that already started were ended by the database at the
 * done moment, and their past occurrences stay. Nothing is removed without
 * asking.
 */
export function useFutureBlocksToast() {
  const queryClient = useQueryClient();

  return useCallback(
    async (task: Task) => {
      if (isRoutine(task)) return;

      const blocks = await listTaskBlocks(task.id).catch(() => []);
      const future = futureBlocks(blocks, new Date());
      if (future.length === 0) return;

      toast(`“${task.title}” still has scheduled time coming up.`, {
        action: {
          label: "Remove future blocks",
          onClick: async () => {
            for (const block of future) await unlinkBlock(block.id);
            await queryClient.invalidateQueries({ queryKey: blockKeys.all });
          },
        },
      });
    },
    [queryClient],
  );
}

/**
 * After a done task (or ended routine) is reopened, offer to start its
 * repeating slots again from today. The old series stay ended, so the
 * calendar never shows occurrences for the time the task was done.
 */
export function useResumeSeriesToast() {
  const queryClient = useQueryClient();

  return useCallback(
    async (task: Task) => {
      const blocks = await listTaskBlocks(task.id).catch(() => []);
      const ended = endedSeries(blocks, new Date());
      if (ended.length === 0) return;

      const what =
        ended.length === 1
          ? "its repeating slot"
          : `its ${ended.length} repeating slots`;
      toast(`Resume ${what} from today?`, {
        action: {
          label: "Resume",
          onClick: async () => {
            const now = new Date();
            for (const block of ended) {
              await scheduleTask(
                task.id,
                resumeStart(block, now),
                blockDurationMinutes(block),
                block.recurrence,
              );
            }
            await queryClient.invalidateQueries({ queryKey: blockKeys.all });
          },
        },
      });
    },
    [queryClient],
  );
}

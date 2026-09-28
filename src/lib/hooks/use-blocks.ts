"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import {
  listBlocks,
  listTaskBlocks,
  listUpcomingBlocks,
  scheduleTask,
  unlinkBlock,
} from "@/lib/data";
import type { Block, Recurrence } from "@/lib/data";

export const blockKeys = {
  all: ["blocks"] as const,
  week: (weekStart: Date, days = 7) =>
    ["blocks", format(weekStart, "yyyy-MM-dd"), days] as const,
  task: (taskId: string) => ["blocks", "task", taskId] as const,
  upcoming: (from: Date) =>
    ["blocks", "upcoming", format(from, "yyyy-MM-dd")] as const,
};

export function useBlocks(weekStart: Date, days = 7) {
  return useQuery({
    queryKey: blockKeys.week(weekStart, days),
    queryFn: () => listBlocks(weekStart, days),
    retry: 1,
  });
}

/** Blocks from `from` onward plus every series (Matrix time cells). */
export function useUpcomingBlocks(from: Date) {
  return useQuery({
    queryKey: blockKeys.upcoming(from),
    queryFn: () => listUpcomingBlocks(from),
    retry: 1,
  });
}

/** Every block linked to one task (task sheet "Scheduled" list). */
export function useTaskBlocks(taskId: string | null) {
  return useQuery({
    queryKey: blockKeys.task(taskId ?? "none"),
    queryFn: () => listTaskBlocks(taskId as string),
    enabled: taskId !== null,
    retry: 1,
  });
}

function useBlocksMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  optimistic?: (
    blocks: Block[] | undefined,
    variables: TVariables,
  ) => Block[] | undefined,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      if (!optimistic) return { previous: undefined };
      await queryClient.cancelQueries({ queryKey: blockKeys.all });
      const previous = queryClient.getQueriesData<Block[]>({
        queryKey: blockKeys.all,
      });
      for (const [key, data] of previous) {
        queryClient.setQueryData<Block[]>(key, optimistic(data, variables));
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.previous ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: blockKeys.all }),
  });
}

export function useScheduleTask() {
  return useBlocksMutation(
    (args: {
      taskId: string;
      start: Date;
      durationMin: number;
      recurrence?: Recurrence;
    }) =>
      scheduleTask(args.taskId, args.start, args.durationMin, args.recurrence),
    (blocks, args) => [
      ...(blocks ?? []),
      {
        id: `optimistic-${args.taskId}-${args.start.getTime()}`,
        task_id: args.taskId,
        user_id: "",
        start_at: args.start.toISOString(),
        end_at: new Date(
          args.start.getTime() + args.durationMin * 60_000,
        ).toISOString(),
        recurrence: args.recurrence ?? "none",
        repeat_until: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
  );
}

export function useUnlinkBlock() {
  return useBlocksMutation(
    (id: string) => unlinkBlock(id),
    (blocks, id) => blocks?.filter((b) => b.id !== id),
  );
}

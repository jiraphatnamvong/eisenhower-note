"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import {
  completeOccurrence,
  listCompletions,
  uncompleteOccurrence,
} from "@/lib/data";
import type { TaskCompletion } from "@/lib/data";

export const completionKeys = {
  all: ["completions"] as const,
  range: (rangeStart: Date, rangeEnd: Date) =>
    [
      "completions",
      format(rangeStart, "yyyy-MM-dd"),
      format(rangeEnd, "yyyy-MM-dd"),
    ] as const,
};

export function useCompletions(rangeStart: Date, rangeEnd: Date) {
  return useQuery({
    queryKey: completionKeys.range(rangeStart, rangeEnd),
    queryFn: () => listCompletions(rangeStart, rangeEnd),
    retry: 1,
  });
}

/** Insert/remove a completion row in every cached range (optimistic). */
function patchCached(
  completions: TaskCompletion[] | undefined,
  taskId: string,
  date: string,
  done: boolean,
): TaskCompletion[] | undefined {
  if (!completions) return completions;
  if (done) {
    if (
      completions.some(
        (c) => c.task_id === taskId && c.occurrence_date === date,
      )
    ) {
      return completions;
    }
    return [
      ...completions,
      {
        id: `optimistic-${taskId}-${date}`,
        task_id: taskId,
        user_id: "",
        occurrence_date: date,
        created_at: new Date().toISOString(),
      },
    ];
  }
  return completions.filter(
    (c) => !(c.task_id === taskId && c.occurrence_date === date),
  );
}

function useCompletionMutation(done: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: { taskId: string; date: string }) => {
      if (done) await completeOccurrence(args.taskId, args.date);
      else await uncompleteOccurrence(args.taskId, args.date);
    },
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: completionKeys.all });
      const previous = queryClient.getQueriesData<TaskCompletion[]>({
        queryKey: completionKeys.all,
      });
      for (const [key, data] of previous) {
        queryClient.setQueryData(
          key,
          patchCached(data, args.taskId, args.date, done),
        );
      }
      return { previous };
    },
    onError: (_error, _args, context) => {
      for (const [key, data] of context?.previous ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: completionKeys.all }),
  });
}

export function useCompleteOccurrence() {
  return useCompletionMutation(true);
}

export function useUncompleteOccurrence() {
  return useCompletionMutation(false);
}

/** Tick or untick today's occurrence of a routine (D12). */
export function useToggleRoutineToday() {
  const complete = useCompleteOccurrence();
  const uncomplete = useUncompleteOccurrence();
  return (taskId: string, done: boolean) => {
    const args = { taskId, date: format(new Date(), "yyyy-MM-dd") };
    (done ? complete : uncomplete).mutate(args);
  };
}

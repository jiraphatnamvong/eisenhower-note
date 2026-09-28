"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createTask, deleteTask, listTasks, updateTask } from "@/lib/data";
import type { Task, TaskPatch } from "@/lib/data";

import { blockKeys } from "./use-blocks";

export const taskKeys = {
  all: ["tasks"] as const,
};

export function useTasks() {
  return useQuery({
    queryKey: taskKeys.all,
    queryFn: () => listTasks(),
    retry: 1,
  });
}

/** Pure cache helper — patch one task in a cached list (optimistic updates). */
export function applyTaskPatch(
  tasks: Task[] | undefined,
  id: string,
  patch: TaskPatch,
): Task[] | undefined {
  return tasks?.map((t) => (t.id === id ? { ...t, ...patch } : t));
}

function useInvalidatingMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useCreateTask() {
  return useInvalidatingMutation((title: string) => createTask({ title }));
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; patch: TaskPatch }) =>
      updateTask(args.id, args.patch),
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const previous = queryClient.getQueryData<Task[]>(taskKeys.all);
      queryClient.setQueryData<Task[]>(taskKeys.all, (old) =>
        applyTaskPatch(old, args.id, args.patch),
      );
      return { previous };
    },
    onError: (_error, _args, context) => {
      if (context?.previous) {
        queryClient.setQueryData(taskKeys.all, context.previous);
      }
    },
    onSettled: (_data, _error, args) => {
      // Marking a task done makes the database end its series, so its
      // blocks change too.
      if (args.patch.status !== undefined) {
        void queryClient.invalidateQueries({ queryKey: blockKeys.all });
      }
      return queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useDeleteTask() {
  return useInvalidatingMutation((id: string) => deleteTask(id));
}

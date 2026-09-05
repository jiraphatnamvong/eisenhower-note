"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

import { blockKeys } from "./use-blocks";
import { completionKeys } from "./use-completions";
import { taskKeys } from "./use-tasks";

/** FR-A2: push changes from other devices into the TanStack Query cache. */
export function useTasksRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const client = createClient();
    const channel = client
      .channel("tasks-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "scheduled_blocks" },
        () => queryClient.invalidateQueries({ queryKey: blockKeys.all }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_completions" },
        () => queryClient.invalidateQueries({ queryKey: completionKeys.all }),
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [queryClient]);
}

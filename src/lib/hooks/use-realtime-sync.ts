"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

import { blockKeys } from "./use-blocks";
import { completionKeys } from "./use-completions";
import { noteKeys } from "./use-notes";
import { taskKeys } from "./use-tasks";

/**
 * Live sync: when a row changes (on another device, or this one), refetch the
 * matching queries. Mounted once in the app shell and on /triage (which has
 * no shell), so every page stays current. An open note's editor keeps its
 * own text, so a refresh never overwrites what's being typed.
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const client = createClient();
    let channel: RealtimeChannel | null = null;
    let cancelled = false;

    void (async () => {
      // Realtime applies RLS using the token a channel joins with. Joining
      // before the session has loaded from cookies joins as signed out, and
      // then no change ever arrives. So hand Realtime the session's token
      // first; supabase-js keeps it current when the token refreshes.
      const { data } = await client.auth.getSession();
      if (cancelled || !data.session) return;
      await client.realtime.setAuth(data.session.access_token);
      if (cancelled) return;

      // A topic of its own per mount: the client is a singleton and
      // `channel(topic)` hands back an existing channel with that topic, even
      // one still closing from the previous page (Matrix → /triage), which
      // would then never deliver.
      channel = client
        .channel(`app-sync-${crypto.randomUUID()}`)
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
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "notes" },
          () => queryClient.invalidateQueries({ queryKey: noteKeys.all }),
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) void client.removeChannel(channel);
    };
  }, [queryClient]);
}

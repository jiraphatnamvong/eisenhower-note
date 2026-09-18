"use client";

import { SparklesIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import { Button } from "@/components/ui/button";
import type { QuadrantId } from "@/lib/data";
import { useTasks, useUpdateTask } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { triageQueue } from "@/lib/triage";
import { cn } from "@/lib/utils";

import type { WorkspaceNotice } from "@/components/nav/app-shell";

const CHOICES: {
  quadrant: Exclude<QuadrantId, 0>;
  key: string;
  label: string;
  hint: string;
  classes: string;
}[] = [
  {
    quadrant: 1,
    key: "1",
    label: "DO",
    hint: "urgent + important",
    classes:
      "border-red-400/50 bg-red-500/20 text-red-200 hover:bg-red-500/40 [&_.key]:text-red-300 [&_.hint]:text-red-300/70",
  },
  {
    quadrant: 2,
    key: "2",
    label: "SCHEDULE",
    hint: "important, not urgent",
    classes:
      "border-blue-400/50 bg-blue-500/20 text-blue-200 hover:bg-blue-500/40 [&_.key]:text-blue-300 [&_.hint]:text-blue-300/70",
  },
  {
    quadrant: 3,
    key: "3",
    label: "DELEGATE",
    hint: "urgent, not important",
    classes:
      "border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/40 [&_.key]:text-amber-300 [&_.hint]:text-amber-300/70",
  },
  {
    quadrant: 4,
    key: "4",
    label: "DELETE",
    hint: "neither",
    classes:
      "border-zinc-400/50 bg-zinc-500/20 text-zinc-200 hover:bg-zinc-500/40 [&_.key]:text-zinc-300 [&_.hint]:text-zinc-300/70",
  },
];

export function TriageClient({ notice }: { notice: WorkspaceNotice }) {
  const router = useRouter();
  const tasksQuery = useTasks();
  useTasksRealtime();
  const updateTask = useUpdateTask();

  const queue = triageQueue(tasksQuery.data ?? []);
  const current = queue[0];
  const remaining = queue.length;

  const assign = useCallback(
    (quadrant: Exclude<QuadrantId, 0>) => {
      if (!current) return;
      // Optimistic update removes the task from the queue immediately, so
      // rapid 1-2-3-4 keying just works.
      updateTask.mutate({ id: current.id, patch: { quadrant } });
    },
    [current, updateTask],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        router.push("/");
        return;
      }
      const choice = CHOICES.find((c) => c.key === e.key);
      if (choice) assign(choice.quadrant);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [assign, router]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-zinc-950/95 p-6 text-white">
      <Button
        variant="ghost"
        size="icon"
        asChild
        className="absolute top-5 right-6 min-h-11 min-w-11 text-zinc-400 hover:text-white"
      >
        <Link href="/" aria-label="Exit triage">
          <XIcon className="size-6" />
        </Link>
      </Button>

      {notice && (
        <p
          role="alert"
          className="absolute top-6 left-6 max-w-xs rounded-md border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300"
        >
          {notice === "not-configured"
            ? "Supabase is not configured — triage needs real credentials in .env.local."
            : "Can’t reach Supabase right now."}
        </p>
      )}

      {tasksQuery.isLoading ? (
        <p className="text-sm text-zinc-400">Loading inbox…</p>
      ) : tasksQuery.isError ? (
        <div className="text-center">
          <p className="text-sm text-zinc-400">
            Couldn’t load tasks: {tasksQuery.error.message}
          </p>
          <Button
            variant="outline"
            className="mt-4 min-h-11 border-zinc-600 bg-transparent text-white hover:bg-zinc-800"
            onClick={() => tasksQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : !current ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-emerald-500/15">
            <SparklesIcon className="size-7 text-emerald-400" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Inbox zero</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Everything has a home. That’s the whole game.
            </p>
          </div>
          <Button asChild className="min-h-11">
            <Link href="/">Back to workspace</Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-zinc-400">
            Inbox:{" "}
            <span className="font-semibold text-amber-400">
              {remaining} remaining
            </span>
          </p>

          <div className="mb-10 w-full max-w-md rounded-xl bg-white px-8 py-6 text-center text-xl font-semibold text-zinc-800 shadow-2xl dark:bg-zinc-900 dark:text-zinc-100">
            {current.title}
          </div>

          <div className="grid w-full max-w-md grid-cols-2 gap-3">
            {CHOICES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => assign(c.quadrant)}
                className={cn(
                  "min-h-20 rounded-xl border p-4 text-left transition-colors",
                  c.classes,
                )}
              >
                <span className="key block text-xs font-bold">[{c.key}]</span>
                <span className="block font-bold">{c.label}</span>
                <span className="hint block text-xs">{c.hint}</span>
              </button>
            ))}
          </div>

          <p className="mt-8 text-xs text-zinc-400">
            desktop: press 1–4 · mobile: tap · Esc to exit
          </p>
        </>
      )}
    </main>
  );
}

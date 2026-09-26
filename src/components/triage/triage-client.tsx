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
      "border-q1/70 bg-q1/30 text-white hover:bg-q1/50 [&_.key]:text-white [&_.hint]:text-white/75",
  },
  {
    quadrant: 2,
    key: "2",
    label: "SCHEDULE",
    hint: "important, not urgent",
    classes:
      "border-q2/70 bg-q2/30 text-white hover:bg-q2/50 [&_.key]:text-white [&_.hint]:text-white/75",
  },
  {
    quadrant: 3,
    key: "3",
    label: "DELEGATE",
    hint: "urgent, not important",
    classes:
      "border-q3/70 bg-q3/30 text-white hover:bg-q3/50 [&_.key]:text-white [&_.hint]:text-white/75",
  },
  {
    quadrant: 4,
    key: "4",
    label: "DELETE",
    hint: "neither",
    classes:
      "border-q4/70 bg-q4/30 text-white hover:bg-q4/50 [&_.key]:text-white [&_.hint]:text-white/75",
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
    <main className="bg-band text-band-foreground flex min-h-dvh flex-col items-center justify-center p-6">
      <Button
        variant="ghost"
        size="icon"
        asChild
        className="text-band-muted hover:text-band-foreground absolute top-5 right-6 min-h-11 min-w-11"
      >
        <Link href="/" aria-label="Exit triage">
          <XIcon className="size-6" />
        </Link>
      </Button>

      {notice && (
        <p
          role="alert"
          className="border-signal/40 bg-signal/10 text-signal absolute top-6 left-6 max-w-xs rounded-md border px-3 py-2 text-xs"
        >
          {notice === "not-configured"
            ? "Supabase is not configured — triage needs real credentials in .env.local."
            : "Can’t reach Supabase right now."}
        </p>
      )}

      {tasksQuery.isLoading ? (
        <p className="text-band-muted text-sm">Loading inbox…</p>
      ) : tasksQuery.isError ? (
        <div className="text-center">
          <p className="text-band-muted text-sm">
            Couldn’t load tasks: {tasksQuery.error.message}
          </p>
          <Button
            variant="outline"
            className="text-band-foreground mt-4 min-h-11 border-white/30 bg-transparent hover:bg-white/10"
            onClick={() => tasksQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : !current ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="bg-q2/20 grid size-14 place-items-center rounded-[4px]">
            <SparklesIcon className="text-q2 size-7" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Inbox zero</h1>
            <p className="text-band-muted mt-1 text-sm">
              Everything has a home. That’s the whole game.
            </p>
          </div>
          <Button asChild className="min-h-11">
            <Link href="/">Back to workspace</Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="text-band-muted mb-6 text-sm">
            Inbox:{" "}
            <span className="text-signal font-semibold">
              {remaining} remaining
            </span>
          </p>

          <div className="bg-card text-card-foreground mb-10 w-full max-w-md rounded-[4px] px-8 py-6 text-center text-xl font-semibold shadow-[0_24px_48px_-16px_oklch(0_0_0/0.5)]">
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

          <p className="text-band-muted mt-8 text-xs">
            desktop: press 1–4 · mobile: tap · Esc to exit
          </p>
        </>
      )}
    </main>
  );
}

"use client";

import { InboxIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import type { WorkspaceNotice } from "@/components/nav/app-shell";
import { Button } from "@/components/ui/button";
import { Plate } from "@/components/workspace/board";
import { BrandMark } from "@/components/workspace/app-header";
import type { QuadrantId } from "@/lib/data";
import { useTasks, useUpdateTask } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { QUADRANTS, formatDeadline, formatEst } from "@/lib/quadrants";
import { triageQueue } from "@/lib/triage";
import { cn } from "@/lib/utils";

// Hover wash per quadrant — fill only, the seams are shared (literal
// classes for the Tailwind scan).
const WASH: Record<number, string> = {
  1: "hover:bg-[color-mix(in_oklab,var(--q1)_10%,var(--card))]",
  2: "hover:bg-[color-mix(in_oklab,var(--q2)_10%,var(--card))]",
  3: "hover:bg-[color-mix(in_oklab,var(--q3)_10%,var(--card))]",
  4: "hover:bg-[color-mix(in_oklab,var(--q4)_10%,var(--card))]",
};

/** Triage (/triage, FR-M4): a sorting desk — one task on the board, four
 *  platforms laid out as the matrix, one key or tap each. */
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
      // Bare keys only: no auto-repeat (holding "4" must not empty the
      // inbox), no browser shortcuts (Cmd/Ctrl+1), nothing typed in a field.
      const target = e.target as HTMLElement | null;
      if (
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target?.isContentEditable ||
        target?.matches("input, textarea, select")
      ) {
        return;
      }
      if (e.key === "Escape") {
        router.push("/");
        return;
      }
      const quadrant = Number(e.key);
      if (quadrant >= 1 && quadrant <= 4) {
        assign(quadrant as Exclude<QuadrantId, 0>);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [assign, router]);

  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <header className="bg-band text-band-foreground shrink-0">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-3 sm:px-5">
          <BrandMark />
          <h1 className="font-condensed text-[15px] font-bold tracking-[0.04em] uppercase">
            Triage
          </h1>
          {current && (
            <p className="font-condensed text-band-muted text-[15px] font-semibold tabular-nums">
              {remaining} remaining
            </p>
          )}
          <Link
            href="/"
            aria-label="Exit triage"
            className="text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground ml-auto grid min-h-11 min-w-11 place-items-center rounded-sm outline-none focus-visible:ring-2"
          >
            <XIcon className="size-5" />
          </Link>
        </div>
      </header>

      {notice && (
        <p
          role="alert"
          className="border-border bg-muted text-foreground border-b px-4 py-2 text-center text-xs"
        >
          {notice === "not-configured"
            ? "Supabase is not configured — triage needs real credentials in .env.local."
            : "Can’t reach Supabase right now."}
        </p>
      )}

      <main className="flex flex-1 flex-col items-center justify-start px-3 pt-3 pb-8 sm:justify-center sm:px-5 sm:pt-8">
        {tasksQuery.isLoading ? (
          <p className="text-muted-foreground text-sm">Loading inbox…</p>
        ) : tasksQuery.isError ? (
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              Couldn’t load tasks: {tasksQuery.error.message}
            </p>
            <Button
              variant="outline"
              className="mt-4 min-h-11"
              onClick={() => tasksQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="w-full max-w-2xl">
            {/* Persistent live region: the next task (or inbox zero) is
                announced as it arrives. */}
            <div aria-live="polite" aria-atomic="true">
              {current ? (
                <TaskOnBoard
                  key={current.id}
                  task={current}
                  remaining={remaining}
                />
              ) : (
                <InboxZero />
              )}
            </div>

            {current && (
              <>
                {/* The four platforms as one seamed board, in matrix order. */}
                <div className="bg-border mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-[4px] border">
                  {QUADRANTS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => assign(q.id)}
                      className={cn(
                        "bg-card focus-visible:ring-ring flex min-h-24 flex-col items-start gap-2 p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset sm:min-h-28 sm:p-4",
                        WASH[q.id],
                      )}
                    >
                      <span className="flex w-full items-center gap-2.5">
                        <Plate className={cn("size-8 text-[19px]", q.dot)}>
                          {q.id}
                        </Plate>
                        <span className="font-condensed text-lg font-bold tracking-[0.04em]">
                          {q.label.toUpperCase()}
                        </span>
                        <kbd className="font-condensed text-muted-foreground ml-auto hidden h-6 min-w-6 rounded-[3px] border px-1 text-center text-[13px] leading-[22px] font-semibold tabular-nums sm:block">
                          {q.id}
                        </kbd>
                      </span>
                      <span className="text-muted-foreground text-[13px] leading-snug">
                        {q.hint}
                      </span>
                    </button>
                  ))}
                </div>

                <p className="font-condensed text-muted-foreground mt-6 hidden text-center text-[13px] font-semibold tracking-[0.04em] uppercase sm:block">
                  Press 1–4 to sort · Esc to exit
                </p>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

/** The task under decision, set as one large departure-board row. */
function TaskOnBoard({
  task,
  remaining,
}: {
  task: NonNullable<ReturnType<typeof triageQueue>[number]>;
  remaining: number;
}) {
  const deadline = task.deadline ? formatDeadline(task.deadline) : null;
  const est = formatEst(task.est_minutes);

  return (
    <section
      aria-label="Task to sort"
      className="bg-card task-row-enter overflow-hidden rounded-[4px] border"
    >
      <div className="bg-band text-band-foreground flex min-h-11 items-center gap-3 px-3">
        <Plate className="text-band-foreground ring-1 ring-white/40 ring-inset">
          <InboxIcon className="size-4" />
        </Plate>
        <span className="font-condensed text-[15px] font-bold tracking-[0.04em] uppercase">
          Inbox
        </span>
        <span className="text-band-muted hidden text-xs sm:inline">
          oldest first
        </span>
        <span
          aria-hidden
          className="font-condensed ml-auto text-lg font-semibold tabular-nums"
        >
          {remaining}
        </span>
      </div>
      <div className="px-4 py-5 sm:px-6 sm:py-7">
        <h2 className="text-[1.5rem] leading-tight font-semibold text-pretty sm:text-[1.75rem]">
          {task.title}
        </h2>
        {(deadline || est) && (
          <p className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 text-sm">
            {deadline && (
              <span className={cn(deadline.urgent && "text-q1 font-semibold")}>
                {deadline.label === "overdue"
                  ? "Overdue"
                  : `Due ${deadline.label}`}
              </span>
            )}
            {est && <span className="tabular-nums">{est}</span>}
          </p>
        )}
      </div>
    </section>
  );
}

function InboxZero() {
  return (
    <section
      aria-label="Inbox zero"
      className="bg-card mx-auto w-full max-w-md overflow-hidden rounded-[4px] border text-center"
    >
      <div className="bg-band text-band-foreground flex h-11 items-center gap-3 px-4">
        <Plate className="text-band-foreground ring-1 ring-white/40 ring-inset">
          0
        </Plate>
        <span className="font-condensed text-[15px] font-bold tracking-[0.04em] uppercase">
          Inbox
        </span>
      </div>
      <div className="px-6 py-8">
        <h2 className="font-condensed text-3xl font-bold">Inbox zero</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Every task has a quadrant.
        </p>
        <Button asChild className="mt-6 min-h-11 px-5">
          <Link href="/">Back to workspace</Link>
        </Button>
      </div>
    </section>
  );
}

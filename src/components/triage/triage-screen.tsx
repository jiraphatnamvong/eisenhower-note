"use client";

import { InboxIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import type { AuthNotice } from "@/lib/auth/resolve-auth";
import { Button } from "@/components/ui/button";
import { BoardBand } from "@/components/board/board";
import { OutlinedPlate, QuadrantPlate } from "@/components/board/plate";
import { LoadingStatus, SkeletonBar } from "@/components/board/skeleton";
import { BrandMark } from "@/components/app-shell/brand-mark";
import type { QuadrantId, Task } from "@/lib/data";
import { useTasks, useUpdateTask } from "@/lib/hooks/use-tasks";
import { useRealtimeSync } from "@/lib/hooks/use-realtime-sync";
import { deadlineRemark, formatDeadline, formatEst } from "@/lib/format";
import { QUADRANTS } from "@/lib/quadrants";
import { ROUTES } from "@/lib/routes";
import { triageQueue } from "@/lib/triage";
import { cn } from "@/lib/utils";
import { SupabaseNotice } from "@/components/app-shell/supabase-notice";

/** Triage (/triage): a sorting desk — one task on the board, four
 *  platforms laid out as the matrix, one key or tap each. */
export function TriageScreen({ notice }: { notice: AuthNotice }) {
  const router = useRouter();
  const tasksQuery = useTasks();
  useRealtimeSync(); // /triage has no app shell, so it syncs itself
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
        router.push(ROUTES.matrix);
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
          <h1 className="caps text-[15px] font-bold">Triage</h1>
          {current && (
            <p className="font-condensed text-band-muted text-[15px] font-semibold tabular-nums">
              {remaining} remaining
            </p>
          )}
          <Link
            href={ROUTES.matrix}
            aria-label="Exit triage"
            className="text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground ml-auto grid min-h-11 min-w-11 place-items-center rounded-sm outline-none focus-visible:ring-2"
          >
            <XIcon className="size-5" />
          </Link>
        </div>
      </header>

      {notice && (
        <SupabaseNotice
          notice={notice}
          effect={
            notice === "not-configured"
              ? "Triage won’t load until then."
              : undefined
          }
          className="text-center"
        />
      )}

      <main className="flex flex-1 flex-col items-center justify-start px-3 pt-3 pb-8 sm:justify-center sm:px-5 sm:pt-8">
        {tasksQuery.isPending ? (
          <TriageSkeleton />
        ) : tasksQuery.isError && !tasksQuery.data ? (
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
                        q.hoverWash,
                      )}
                    >
                      <span className="flex w-full items-center gap-2.5">
                        <QuadrantPlate quadrant={q.id} size="lg" />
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

                <p className="caps text-muted-foreground mt-6 hidden text-center text-[13px] font-semibold sm:block">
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
function TaskOnBoard({ task, remaining }: { task: Task; remaining: number }) {
  const deadline = task.deadline ? formatDeadline(task.deadline) : null;
  const est = formatEst(task.est_minutes);

  return (
    <section
      aria-label="Task to sort"
      className="bg-card task-row-enter overflow-hidden rounded-[4px] border"
    >
      <BoardBand
        plate={
          <OutlinedPlate>
            <InboxIcon className="size-4" />
          </OutlinedPlate>
        }
        title="Inbox"
        hint="oldest first"
        count={remaining}
        countHidden
      />
      <div className="px-4 py-5 sm:px-6 sm:py-7">
        <h2 className="text-[1.5rem] leading-tight font-semibold text-pretty sm:text-[1.75rem]">
          {task.title}
        </h2>
        {(deadline || est) && (
          <p className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 text-sm">
            {deadline && (
              <span className={cn(deadline.urgent && "text-q1 font-semibold")}>
                {deadlineRemark(deadline.label)}
              </span>
            )}
            {est && <span className="tabular-nums">{est}</span>}
          </p>
        )}
      </div>
    </section>
  );
}

/** The sorting desk's shape while the inbox loads: the task board and the
 *  four platforms, with no task in them yet. */
function TriageSkeleton() {
  return (
    <div className="w-full max-w-2xl">
      <LoadingStatus loading>Loading inbox…</LoadingStatus>
      <div aria-hidden className="bg-card overflow-hidden rounded-[4px] border">
        <BoardBand
          plate={
            <OutlinedPlate>
              <InboxIcon className="size-4" />
            </OutlinedPlate>
          }
          title="Inbox"
          hint="oldest first"
          count={null}
        />
        <div className="flex flex-col gap-3 px-4 py-5 sm:px-6 sm:py-7">
          <SkeletonBar className="h-6 w-3/4 sm:h-7" />
          <SkeletonBar className="h-3 w-1/4" />
        </div>
      </div>
      <div
        aria-hidden
        className="bg-border mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-[4px] border"
      >
        {QUADRANTS.map((q) => (
          <div
            key={q.id}
            className="bg-card flex min-h-24 flex-col gap-2 p-3 sm:min-h-28 sm:p-4"
          >
            <span className="flex items-center gap-2.5">
              <SkeletonBar className="size-8 rounded-[3px]" />
              <SkeletonBar className="h-4 w-20" />
            </span>
            <SkeletonBar className="h-2.5 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}

function InboxZero() {
  return (
    <section
      aria-label="Inbox zero"
      className="bg-card mx-auto w-full max-w-md overflow-hidden rounded-[4px] border text-center"
    >
      <BoardBand plate={<OutlinedPlate>0</OutlinedPlate>} title="Inbox" />
      <div className="px-6 py-8">
        <h2 className="font-condensed text-3xl font-bold">Inbox zero</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Every task has a quadrant.
        </p>
        <Button asChild className="mt-6 min-h-11 px-5">
          <Link href={ROUTES.matrix}>Back to workspace</Link>
        </Button>
      </div>
    </section>
  );
}

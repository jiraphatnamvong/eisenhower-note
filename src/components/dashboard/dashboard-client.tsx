"use client";

import { useQueryClient } from "@tanstack/react-query";
import { addDays, format, isToday, startOfDay, startOfWeek } from "date-fns";
import {
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  RepeatIcon,
  UploadIcon,
} from "lucide-react";
import { useMemo, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { blockTimeRange, expandBlocks } from "@/lib/calendar";
import { exportIcs, exportJson, exportMarkdown, importJson } from "@/lib/data";
import type { Task } from "@/lib/data";
import { useBlocks } from "@/lib/hooks/use-blocks";
import {
  useCompleteOccurrence,
  useCompletions,
  useUncompleteOccurrence,
} from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { quadrantById } from "@/lib/quadrants";
import { completionSet, isRoutine, routineDoneToday } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DashboardClient() {
  useTasksRealtime();
  const queryClient = useQueryClient();
  const openTask = useUIStore((s) => s.openTask);
  const fileRef = useRef<HTMLInputElement>(null);

  const now = new Date();
  const todayStr = format(now, "yyyy-MM-dd");
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const dayStart = startOfDay(now);
  const dayEnd = addDays(dayStart, 1);

  const { data: tasks } = useTasks();
  const { data: blocks } = useBlocks(weekStart);
  const { data: completions } = useCompletions(
    weekStart,
    addDays(weekStart, 7),
  );
  const completeOccurrence = useCompleteOccurrence();
  const uncompleteOccurrence = useUncompleteOccurrence();

  const tasksById = useMemo(
    () => new Map((tasks ?? []).map((t) => [t.id, t])),
    [tasks],
  );

  // ── Module 1: Due & overdue ──────────────────────────────────────────
  const openTasks = (tasks ?? []).filter((t) => t.status !== "done");
  const overdue = openTasks
    .filter((t) => t.deadline !== null && t.deadline < todayStr)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  const upcomingDays = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(dayStart, i);
    const dayStr = format(day, "yyyy-MM-dd");
    const label =
      i === 0 ? "Today" : i === 1 ? "Tomorrow" : format(day, "EEEE");
    const due = openTasks
      .filter((t) => t.deadline === dayStr)
      .sort((a, b) => a.title.localeCompare(b.title));
    return { dayStr, label, due };
  }).filter((d) => d.due.length > 0);
  const nothingDue = overdue.length === 0 && upcomingDays.length === 0;

  // ── Module 2: Today at a glance ──────────────────────────────────────
  const todaysBlocks = expandBlocks(
    blocks ?? [],
    dayStart,
    dayEnd,
    tasksById,
  ).filter((b) => isToday(b.occurrenceStart));
  const routines = openTasks.filter(isRoutine);
  const doneSet = completionSet(completions ?? []);
  const nothingToday = todaysBlocks.length === 0 && routines.length === 0;

  function toggleRoutine(task: Task, checked: boolean | "indeterminate") {
    const args = { taskId: task.id, date: todayStr };
    if (checked === true) completeOccurrence.mutate(args);
    else uncompleteOccurrence.mutate(args);
  }

  // ── Module 3: Export & backup (moved verbatim from the old review) ───
  async function onExport(kind: "json" | "md" | "ics") {
    try {
      const stamp = format(new Date(), "yyyy-MM-dd");
      if (kind === "json") {
        download(await exportJson(), `eisenhower-note-${stamp}.json`);
      } else if (kind === "md") {
        download(await exportMarkdown(), `eisenhower-note-${stamp}.md`);
      } else {
        download(await exportIcs(), `eisenhower-note-${stamp}.ics`);
      }
      toast.success("Export downloaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed.");
    }
  }

  async function onImport(file: File) {
    try {
      await importJson(await file.text());
      await queryClient.invalidateQueries();
      toast.success("Import complete — your data was restored.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed.");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 sm:p-6">
      <h1 className="text-lg font-bold tracking-tight">Dashboard</h1>

      {/* Due & overdue */}
      <section className="bg-card rounded-xl border p-4 shadow-sm">
        <h2 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
          Due & overdue
        </h2>
        {nothingDue ? (
          <p className="text-muted-foreground mt-3 text-sm">
            Nothing due this week.
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {overdue.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Overdue
                </h3>
                <ul className="mt-1 divide-y divide-red-200/60 dark:divide-red-900/40">
                  {overdue.map((task) => {
                    const q = quadrantById(task.quadrant);
                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() => openTask(task.id)}
                          className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-red-50/60 dark:hover:bg-red-950/20"
                        >
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              q?.dot ?? "bg-muted-foreground",
                            )}
                            aria-hidden
                          />
                          <span className="flex-1 text-sm font-medium text-red-700 dark:text-red-400">
                            {task.title}
                          </span>
                          <span className="shrink-0 text-xs text-red-600/80 tabular-nums dark:text-red-400/80">
                            {format(
                              new Date(`${task.deadline}T00:00:00`),
                              "MMM d",
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {upcomingDays.map((day) => (
              <div key={day.dayStr}>
                <h3 className="text-muted-foreground text-xs font-semibold">
                  {day.label}
                </h3>
                <ul className="mt-1 divide-y">
                  {day.due.map((task) => {
                    const q = quadrantById(task.quadrant);
                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() => openTask(task.id)}
                          className="hover:bg-muted/60 flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors"
                        >
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              q?.dot ?? "bg-muted-foreground",
                            )}
                            aria-hidden
                          />
                          <span className="flex-1 text-sm">{task.title}</span>
                          {q && (
                            <span
                              className={cn(
                                "shrink-0 text-xs font-medium",
                                q.title,
                              )}
                            >
                              Q{q.id} {q.label}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Today at a glance */}
      <section className="bg-card rounded-xl border p-4 shadow-sm">
        <h2 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
          Today at a glance
        </h2>
        {nothingToday ? (
          <p className="text-muted-foreground mt-3 text-sm">
            Nothing scheduled today — add a time slot from a task’s schedule
            button.
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {todaysBlocks.length > 0 && (
              <ul className="divide-y">
                {todaysBlocks.map((block) => {
                  const task = tasksById.get(block.task_id);
                  const q = quadrantById(task?.quadrant ?? 0);
                  return (
                    <li key={`${block.id}-${block.occurrenceStart.getTime()}`}>
                      <button
                        type="button"
                        onClick={() => openTask(block.task_id)}
                        className="hover:bg-muted/60 flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors"
                      >
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            q?.dot ?? "bg-muted-foreground",
                          )}
                          aria-hidden
                        />
                        <span className="text-muted-foreground w-24 shrink-0 text-xs tabular-nums">
                          {blockTimeRange(
                            block.occurrenceStart,
                            block.occurrenceEnd,
                          )}
                        </span>
                        <span className="flex-1 text-sm">
                          {task?.title ?? "Untitled"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {routines.length > 0 && (
              <div>
                <h3 className="text-muted-foreground text-xs font-semibold">
                  Routines
                </h3>
                <ul className="mt-1 divide-y">
                  {routines.map((task) => {
                    const doneToday = routineDoneToday(task, doneSet, now);
                    return (
                      <li key={task.id} className="flex items-stretch">
                        <div className="grid place-items-center pl-2.5">
                          <Checkbox
                            aria-label={`Mark "${task.title}" done today`}
                            checked={doneToday}
                            onCheckedChange={(checked) =>
                              toggleRoutine(task, checked)
                            }
                            className="size-5"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => openTask(task.id)}
                          className={cn(
                            "hover:bg-muted/60 flex min-h-11 flex-1 items-center gap-1.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                            doneToday &&
                              "text-muted-foreground line-through opacity-60",
                          )}
                        >
                          <RepeatIcon
                            className="text-muted-foreground size-3 shrink-0"
                            aria-hidden
                          />
                          {task.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Export & backup */}
      <section className="bg-card rounded-xl border p-4 shadow-sm">
        <h2 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
          Export & backup
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-9"
            onClick={() => onExport("json")}
          >
            <FileJsonIcon data-icon="inline-start" />
            JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-9"
            onClick={() => onExport("md")}
          >
            <FileTextIcon data-icon="inline-start" />
            Markdown
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-9"
            onClick={() => onExport("ics")}
          >
            <DownloadIcon data-icon="inline-start" />
            Calendar (.ics)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-9"
            onClick={() => fileRef.current?.click()}
          >
            <UploadIcon data-icon="inline-start" />
            Import JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            aria-label="Import JSON export"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onImport(file);
              e.target.value = "";
            }}
          />
        </div>
        <p className="text-muted-foreground mt-2 text-[11px]">
          JSON is full-fidelity and re-importable. ICS covers this week + the
          next 4 (recurring blocks as repeating events).
        </p>
      </section>
    </div>
  );
}

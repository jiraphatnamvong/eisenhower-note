"use client";

import { useQuery } from "@tanstack/react-query";
import { addWeeks, endOfWeek, format, isSameWeek, startOfWeek } from "date-fns";
import {
  ArrowLeftIcon,
  ChartColumnIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  CalendarIcon,
  InfoIcon,
  UploadIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Bar, BarChart, XAxis } from "recharts";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  exportIcs,
  exportJson,
  exportMarkdown,
  importJson,
  listAllBlocks,
  listAllCompletions,
  listAllTasks,
} from "@/lib/data";
import { useQueryClient } from "@tanstack/react-query";
import { QUADRANTS } from "@/lib/quadrants";
import { focusTrend, weekAnalytics } from "@/lib/review";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { cn } from "@/lib/utils";

import type { WorkspaceNotice } from "../workspace/workspace";

const chartConfig = {
  score: { label: "Q2 focus %", color: "var(--primary)" },
} satisfies ChartConfig;

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReviewClient({ notice }: { notice: WorkspaceNotice }) {
  useTasksRealtime();
  const queryClient = useQueryClient();
  const [anchor, setAnchor] = useState(() => new Date());
  const fileRef = useRef<HTMLInputElement>(null);

  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });
  const isCurrentWeek = isSameWeek(anchor, new Date(), { weekStartsOn: 1 });

  const { data: tasks } = useQuery({
    queryKey: ["tasks", "all"],
    queryFn: () => listAllTasks(),
  });
  const { data: blocks } = useQuery({
    queryKey: ["blocks", "all"],
    queryFn: () => listAllBlocks(),
  });
  const { data: completions } = useQuery({
    queryKey: ["completions", "all"],
    queryFn: () => listAllCompletions(),
  });

  const analytics = weekAnalytics(
    tasks ?? [],
    blocks ?? [],
    completions ?? [],
    weekStart,
  );
  const trend = focusTrend(tasks ?? [], blocks ?? [], weekStart, 8);
  const trendData = trend.map((t) => ({ label: t.label, score: t.score ?? 0 }));
  const maxHours = Math.max(...analytics.hoursPerQuadrant, 1);
  const isEmptyWeek =
    analytics.totalHours === 0 &&
    analytics.completedCount === 0 &&
    analytics.deletedWinCount === 0 &&
    analytics.routineStats.every((r) => r.done === 0);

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
    <main className="bg-muted/40 min-h-dvh">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 p-4 sm:p-6">
        <header className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="min-h-9">
            <Link href="/">
              <ArrowLeftIcon data-icon="inline-start" />
              Workspace
            </Link>
          </Button>
          <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <ChartColumnIcon className="text-primary size-5" />
            Weekly review
          </h1>
        </header>

        {notice && (
          <p
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
          >
            {notice === "not-configured"
              ? "Supabase is not configured — review data needs real credentials."
              : "Can’t reach Supabase right now."}
          </p>
        )}

        {/* Week picker */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous week"
            onClick={() => setAnchor(addWeeks(anchor, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <h2 className="text-sm font-semibold">
            Week of {format(weekStart, "MMM d")} –{" "}
            {format(endOfWeek(anchor, { weekStartsOn: 1 }), "MMM d, yyyy")}
          </h2>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next week"
            onClick={() => setAnchor(addWeeks(anchor, 1))}
          >
            <ChevronRightIcon />
          </Button>
          {!isCurrentWeek && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-8"
              onClick={() => setAnchor(new Date())}
            >
              This week
            </Button>
          )}
        </div>

        {/* Q2 Focus Score (FR-R2) */}
        <section className="bg-card rounded-xl border p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <h3 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
              Q2 Focus Score
            </h3>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="What is the Q2 Focus Score?"
                  className="text-muted-foreground hover:text-foreground grid min-h-11 min-w-11 place-items-center sm:min-h-6 sm:min-w-6"
                >
                  <InfoIcon className="size-3.5" aria-hidden />
                </button>
              </PopoverTrigger>
              <PopoverContent className="text-xs">
                Percentage of this week’s scheduled time spent in Quadrant 2 —
                important but not urgent work. That’s the quadrant that prevents
                future fires; higher is better.
              </PopoverContent>
            </Popover>
            <span className="text-muted-foreground ml-auto text-[10px]">
              8-week trend
            </span>
          </div>
          <div className="mt-2 flex items-end gap-4">
            <span className="text-primary text-4xl font-bold tracking-tight tabular-nums">
              {analytics.q2Score === null ? "—" : `${analytics.q2Score}%`}
            </span>
            <ChartContainer config={chartConfig} className="h-20 flex-1">
              <BarChart data={trendData}>
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  fontSize={10}
                  interval="preserveStartEnd"
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="score"
                  fill="var(--color-score)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </section>

        {isEmptyWeek ? (
          <section className="bg-card flex flex-col items-center gap-3 rounded-xl border p-8 text-center shadow-sm">
            <span className="bg-primary/10 text-primary grid size-12 place-items-center rounded-xl">
              <CalendarIcon className="size-6" />
            </span>
            <div>
              <p className="text-sm font-medium">Nothing scheduled this week</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Drag tasks onto the calendar to timebox them — then come back to
                see where your time went.
              </p>
            </div>
          </section>
        ) : (
          <>
            {/* Hours per quadrant (FR-R1) */}
            <section className="bg-card rounded-xl border p-4 shadow-sm">
              <h3 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                Hours per quadrant
              </h3>
              <div className="mt-3 space-y-2">
                {QUADRANTS.map((q) => {
                  const hours = analytics.hoursPerQuadrant[q.id];
                  return (
                    <div key={q.id} className="flex items-center gap-2 text-xs">
                      <span
                        className={cn("w-14 shrink-0 font-medium", q.title)}
                      >
                        Q{q.id} {q.label}
                      </span>
                      <div className="bg-muted h-4 flex-1 overflow-hidden rounded">
                        <div
                          className={cn("h-full rounded", q.dot)}
                          style={{ width: `${(hours / maxHours) * 100}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right tabular-nums">
                        {hours % 1 === 0 ? hours : hours.toFixed(1)}h
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-muted-foreground mt-3 text-xs">
                Completed: {analytics.completedCount} · Deleted (win!):{" "}
                {analytics.deletedWinCount}
              </p>
            </section>

            {/* Routines (D12) */}
            {analytics.routineStats.length > 0 && (
              <section className="bg-card rounded-xl border p-4 shadow-sm">
                <h3 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                  Routines
                </h3>
                <div className="mt-3 space-y-2">
                  {analytics.routineStats.map(({ task, done, total }) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span>{task.title}</span>
                      <Badge
                        variant={done >= total ? "default" : "secondary"}
                        className="tabular-nums"
                      >
                        {done}/{total}{" "}
                        {task.repeats === "daily" ? "days" : "time"}
                        {total === 1 && done !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Export & import (FR-P1, FR-C6) */}
        <section className="bg-card rounded-xl border p-4 shadow-sm">
          <h3 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
            Export & backup
          </h3>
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
    </main>
  );
}

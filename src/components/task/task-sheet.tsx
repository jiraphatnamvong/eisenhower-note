"use client";

import { addDays, format, startOfWeek } from "date-fns";
import { CheckIcon, PencilIcon, RepeatIcon, XIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Recurrence, Task } from "@/lib/data";
import { useTaskBlocks, useUnlinkBlock } from "@/lib/hooks/use-blocks";
import {
  useCompletions,
  useToggleRoutineToday,
} from "@/lib/hooks/use-completions";
import {
  useFutureBlocksToast,
  useResumeSeriesToast,
} from "@/lib/hooks/use-future-blocks-toast";
import { useDeleteTask, useTasks, useUpdateTask } from "@/lib/hooks/use-tasks";
import { countChecklist, toggleChecklistItem } from "@/lib/markdown";
import { completionSet, isRoutine, routineDoneToday } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";

// marked + dompurify stay out of the main bundle — the preview loads only
// when the sheet is open and notes exist.
const MarkdownView = dynamic(
  () => import("./markdown-view").then((m) => m.MarkdownView),
  {
    ssr: false,
    loading: () => <p className="text-muted-foreground text-xs">Rendering…</p>,
  },
);

const EST_OPTIONS = [
  { value: "none", label: "—" },
  { value: "30", label: "30m" },
  { value: "60", label: "1h" },
  { value: "120", label: "2h" },
  { value: "180", label: "3h" },
];

const STATUS_LABELS: Record<Task["status"], string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

/** A done routine has ended rather than been completed. */
function statusLabel(task: Task): string {
  return task.status === "done" && isRoutine(task)
    ? "Ended"
    : STATUS_LABELS[task.status];
}

/** "Deleting is a win": a small burst when a Q4 task is deleted. */
function celebrateQ4Delete() {
  void import("canvas-confetti").then(({ default: confetti }) =>
    confetti({
      particleCount: 60,
      spread: 70,
      startVelocity: 26,
      scalar: 0.8,
      origin: { x: 0.8, y: 0.75 },
      // --q4, --signal, --band (Departure Board tokens, as hex).
      colors: ["#676f7e", "#f8cc2f", "#142546"],
    }),
  );
}

export function TaskSheet() {
  const selectedTaskId = useUIStore((s) => s.selectedTaskId);
  const closeTask = useUIStore((s) => s.closeTask);
  const { data: tasks } = useTasks();
  const task = tasks?.find((t) => t.id === selectedTaskId);
  // Keep showing the last task while the panel slides away, so it never
  // leaves as an empty frame.
  const [lastTask, setLastTask] = useState(task);
  if (task && task !== lastTask) setLastTask(task);
  const shown = task ?? lastTask;

  return (
    <Sheet
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open) closeTask();
      }}
    >
      {/* Phones: a near-full-height bottom sheet (a long form with a
          keyboard). From sm: a right-hand panel. */}
      <SheetContent
        side="adaptive"
        className="gap-0 max-sm:h-[calc(100dvh-2.5rem)]"
      >
        {shown && <TaskForm key={shown.id} task={shown} />}
      </SheetContent>
    </Sheet>
  );
}

function TaskForm({ task }: { task: Task }) {
  const closeTask = useUIStore((s) => s.closeTask);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const notifyFutureBlocks = useFutureBlocksToast();
  const offerResume = useResumeSeriesToast();

  const [title, setTitle] = useState(task.title);
  const [quadrant, setQuadrant] = useState(String(task.quadrant));
  const [deadline, setDeadline] = useState(task.deadline ?? "");
  const [est, setEst] = useState(
    task.est_minutes ? String(task.est_minutes) : "none",
  );
  const [notes, setNotes] = useState(task.notes_md ?? "");
  const [editingNotes, setEditingNotes] = useState(!task.notes_md);
  // A routine is a task that repeats: the Type picker only decides whether
  // `repeats` is "none" or the chosen cadence.
  const [routine, setRoutine] = useState(isRoutine(task));
  const [repeats, setRepeats] = useState<Recurrence>(
    isRoutine(task) ? task.repeats : "daily",
  );
  const [confirming, setConfirming] = useState<"end" | "delete" | null>(null);

  const pending = updateTask.isPending || deleteTask.isPending;

  // Routine check-off state for the "Done today" button.
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const { data: completions } = useCompletions(
    weekStart,
    addDays(weekStart, 7),
  );
  const toggleRoutineToday = useToggleRoutineToday();
  const doneToday = routineDoneToday(
    task,
    completionSet(completions ?? []),
    new Date(),
  );

  function save() {
    updateTask.mutate(
      {
        id: task.id,
        patch: {
          title: title.trim() || task.title,
          quadrant: Number(quadrant) as Task["quadrant"],
          deadline: deadline || null,
          est_minutes: est === "none" ? null : Number(est),
          notes_md: notes || null,
          repeats: routine ? repeats : "none",
        },
      },
      { onSuccess: () => closeTask() },
    );
  }

  function setStatus(status: Task["status"], closeSheet = true) {
    const wasDone = task.status === "done";
    updateTask.mutate(
      { id: task.id, patch: { status } },
      {
        onSuccess: () => {
          if (closeSheet) closeTask();
          // Blocks are never removed silently: offer to clear future ones.
          if (status === "done") void notifyFutureBlocks(task);
          // Reopening leaves ended series ended; offer fresh ones from today.
          if (wasDone && status !== "done") void offerResume(task);
        },
      },
    );
  }

  function toggleDoneToday() {
    toggleRoutineToday(task.id, !doneToday);
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2.5">
          Edit {isRoutine(task) ? "routine" : "task"}
          <Badge
            variant="outline"
            className="border-band-muted/50 text-band-muted font-sans font-normal tracking-normal normal-case"
          >
            {statusLabel(task)}
          </Badge>
        </SheetTitle>
      </SheetHeader>

      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-sm">
        <div className="space-y-1.5">
          <Label>Status</Label>
          {task.status === "done" ? (
            <div className="flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-muted-foreground text-xs">
                {statusLabel(task)}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setStatus("open")}
                disabled={pending}
                className="min-h-11 sm:min-h-7"
              >
                Reopen
              </Button>
            </div>
          ) : (
            <ToggleGroup
              type="single"
              variant="outline"
              value={task.status}
              onValueChange={(v) => v && setStatus(v as Task["status"], false)}
              className="w-full"
            >
              <ToggleGroupItem
                value="open"
                aria-label="Status: open"
                className="min-h-11 flex-1 sm:min-h-8"
                disabled={pending}
              >
                Open
              </ToggleGroupItem>
              <ToggleGroupItem
                value="in_progress"
                aria-label="Status: in progress"
                className="min-h-11 flex-1 sm:min-h-8"
                disabled={pending}
              >
                In progress
              </ToggleGroupItem>
            </ToggleGroup>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="task-type">Type</Label>
            <Select
              value={routine ? "routine" : "task"}
              onValueChange={(v) => setRoutine(v === "routine")}
            >
              <SelectTrigger id="task-type" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="task">Task</SelectItem>
                <SelectItem value="routine">Routine</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {routine && (
            <div className="space-y-1.5">
              <Label htmlFor="task-repeats">Repeats</Label>
              <Select
                value={repeats}
                onValueChange={(v) => setRepeats(v as Recurrence)}
              >
                <SelectTrigger id="task-repeats" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-title">Title</Label>
          <Input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-quadrant">Quadrant</Label>
          <Select value={quadrant} onValueChange={setQuadrant}>
            <SelectTrigger id="task-quadrant" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Inbox</SelectItem>
              <SelectItem value="1">1 · Do</SelectItem>
              <SelectItem value="2">2 · Schedule</SelectItem>
              <SelectItem value="3">3 · Delegate</SelectItem>
              <SelectItem value="4">4 · Delete</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="task-deadline">Deadline</Label>
            <Input
              id="task-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-est">Est. duration</Label>
            <Select value={est} onValueChange={setEst}>
              <SelectTrigger id="task-est" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EST_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <ScheduledBlocks taskId={task.id} />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="task-notes">Notes (Markdown)</Label>
            <div className="flex items-center gap-2">
              {countChecklist(notes).total > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {countChecklist(notes).done}/{countChecklist(notes).total}
                </Badge>
              )}
              {notes.trim() && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setEditingNotes((v) => !v)}
                >
                  <PencilIcon data-icon="inline-start" />
                  {editingNotes ? "Preview" : "Edit"}
                </Button>
              )}
            </div>
          </div>
          {editingNotes || !notes.trim() ? (
            <Textarea
              id="task-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={6}
              placeholder={"## Context\n- [ ] first step"}
              className="font-mono text-xs"
            />
          ) : (
            <MarkdownView
              markdown={notes}
              onToggleItem={(index) => {
                // Checklist ticks save immediately.
                const next = toggleChecklistItem(notes, index);
                setNotes(next);
                updateTask.mutate({ id: task.id, patch: { notes_md: next } });
              }}
            />
          )}
        </div>

        {updateTask.isError && (
          <p role="alert" className="text-destructive text-xs">
            {updateTask.error.message}
          </p>
        )}
      </div>

      <SheetFooter className="border-t">
        <div className="flex w-full gap-2">
          <Button
            onClick={save}
            disabled={pending || !title.trim()}
            className="min-h-11 flex-1"
          >
            Save
          </Button>
          {task.status === "done" ? null : isRoutine(task) ? (
            <Button
              variant={doneToday ? "secondary" : "outline"}
              onClick={toggleDoneToday}
              disabled={pending}
              className="min-h-11 flex-1"
            >
              {doneToday && <CheckIcon data-icon="inline-start" />}
              Done today
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => setStatus("done")}
              disabled={pending}
              className="min-h-11 flex-1"
            >
              <CheckIcon data-icon="inline-start" />
              Mark done
            </Button>
          )}
        </div>
        <div className="flex w-full gap-2">
          {isRoutine(task) && task.status !== "done" && (
            <Button
              variant="outline"
              onClick={() => setConfirming("end")}
              disabled={pending}
              className="min-h-11 flex-1"
            >
              End routine
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => setConfirming("delete")}
            disabled={pending}
            className="text-destructive min-h-11 flex-1"
          >
            Delete
          </Button>
        </div>
      </SheetFooter>

      <ConfirmDialog
        open={confirming === "end"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="End this routine?"
        description="Your check-off history stays, and so do past slots on the calendar. Its repeating slots stop from now. You can reopen it later."
        confirmLabel="End routine"
        onConfirm={() => setStatus("done")}
      />
      <ConfirmDialog
        open={confirming === "delete"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Delete permanently?"
        description="Permanently delete this task and all its scheduled history? This can't be undone."
        confirmLabel="Delete forever"
        destructive
        onConfirm={() =>
          deleteTask.mutate(task.id, {
            onSuccess: () => {
              closeTask();
              if (task.quadrant === 4) celebrateQ4Delete();
            },
          })
        }
      />
    </>
  );
}

/** The task's blocks with per-block unlink — the explicit delete path.
 *  An ended series says until when it ran. */
function ScheduledBlocks({ taskId }: { taskId: string }) {
  const { data: blocks } = useTaskBlocks(taskId);
  const unlinkBlock = useUnlinkBlock();
  const [confirmSeries, setConfirmSeries] = useState<string | null>(null);

  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <Label>Scheduled</Label>
      <div className="space-y-1.5">
        {blocks.map((block) => (
          <div
            key={block.id}
            className="border-signal/60 bg-signal/15 flex items-center justify-between rounded-md border px-3 py-2 text-xs"
          >
            <span className="flex items-center gap-1.5">
              {block.recurrence !== "none" && (
                <RepeatIcon className="size-3" aria-label="Repeating series" />
              )}
              {format(new Date(block.start_at), "EEE, MMM d · H:mm")}–
              {format(new Date(block.end_at), "H:mm")}
              {block.recurrence !== "none" && block.repeat_until && (
                <span className="text-muted-foreground">
                  · until {format(new Date(block.repeat_until), "MMM d")}
                </span>
              )}
            </span>
            <button
              type="button"
              aria-label="Unlink block"
              onClick={() =>
                block.recurrence !== "none"
                  ? setConfirmSeries(block.id)
                  : unlinkBlock.mutate(block.id)
              }
              className="text-muted-foreground hover:text-destructive grid min-h-11 min-w-11 place-items-center sm:min-h-6 sm:min-w-6"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      <ConfirmDialog
        open={confirmSeries !== null}
        onOpenChange={(open) => !open && setConfirmSeries(null)}
        title="Remove this recurring series?"
        description="This removes the whole series from the calendar. The task and its completion history stay."
        confirmLabel="Remove series"
        onConfirm={() => {
          if (confirmSeries) unlinkBlock.mutate(confirmSeries);
        }}
      />
    </div>
  );
}

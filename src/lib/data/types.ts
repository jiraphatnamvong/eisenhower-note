// Row types mirroring supabase/migrations/ (docs/ARCHITECTURE.md §5 + D12).

/** A done routine has ended: its series stop, its check-off history stays. */
export type TaskStatus = "open" | "in_progress" | "done";

/** 0 = inbox, 1 = Do, 2 = Schedule, 3 = Delegate, 4 = Delete. */
export type QuadrantId = 0 | 1 | 2 | 3 | 4;

export type Recurrence = "none" | "daily" | "weekly";

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
}

/** D12: 'routine' = recurring routine with per-day check-off. */
export type TaskType = "task" | "routine";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  notes_md: string | null;
  quadrant: QuadrantId;
  status: TaskStatus;
  /** ISO date string (yyyy-mm-dd) or null. */
  deadline: string | null;
  est_minutes: number | null;
  type: TaskType;
  /** Repeat cadence for routines ('none' for plain tasks). */
  repeats: Recurrence;
  /** Manual order within a quadrant; fractional inserts average neighbours. */
  position: number;
  created_at: string;
  updated_at: string;
}

export type TaskPatch = Partial<
  Pick<
    Task,
    | "title"
    | "notes_md"
    | "quadrant"
    | "status"
    | "deadline"
    | "est_minutes"
    | "type"
    | "repeats"
    | "position"
  >
>;

export interface Block {
  id: string;
  task_id: string;
  user_id: string;
  start_at: string;
  end_at: string;
  recurrence: Recurrence;
  /** When a series stops (set by the database when its task becomes done);
   *  null = repeats forever. Ignored for one-off blocks. */
  repeat_until: string | null;
  created_at: string;
  updated_at: string;
}

/** FR-N1: standalone markdown note. */
export interface Note {
  id: string;
  user_id: string;
  title: string;
  content_md: string;
  created_at: string;
  updated_at: string;
}

export type NotePatch = Partial<Pick<Note, "title" | "content_md">>;

/** D12: one row per routine check-off ("done today"). */
export interface TaskCompletion {
  id: string;
  task_id: string;
  user_id: string;
  /** ISO date string (yyyy-mm-dd). */
  occurrence_date: string;
  created_at: string;
}

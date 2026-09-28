// Row types mirroring supabase/migrations/ (see docs/database/DATABASE.md).

/** A done routine has ended: its series stop, its check-off history stays. */
export type TaskStatus = "open" | "in_progress" | "done";

/** 0 = inbox, 1 = Do, 2 = Schedule, 3 = Delegate, 4 = Delete. */
export type QuadrantId = 0 | 1 | 2 | 3 | 4;

export type Recurrence = "none" | "daily" | "weekly";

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
  /** 'none' for a one-off task; daily or weekly makes it a routine. */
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

/** A standalone note (Notes page). */
export interface Note {
  id: string;
  user_id: string;
  title: string;
  content_md: string;
  created_at: string;
  updated_at: string;
}

export type NotePatch = Partial<Pick<Note, "title" | "content_md">>;

/** One routine checked off on one local day ("done today"). */
export interface TaskCompletion {
  id: string;
  task_id: string;
  user_id: string;
  /** ISO date string (yyyy-mm-dd). */
  occurrence_date: string;
  created_at: string;
}

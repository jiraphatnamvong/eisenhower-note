import { POSITION_GAP } from "@/lib/ordering";
import type { QuadrantId, Recurrence, TaskStatus } from "@/lib/data/types";

// The guest demo's sample workspace (docs/SPEC.md §11). Pure: it builds a
// version-2 backup that the database function `import_backup` loads into the
// new guest account, so the demo uses the same path as a real restore.

/** How long a guest workspace lives before the daily cron deletes it. */
export const GUEST_LIFETIME_DAYS = 7;

/** Where the visitor's clock is: their local date and UTC offset. */
export interface DemoClock {
  /** Local date, yyyy-mm-dd. */
  today: string;
  /** `Date#getTimezoneOffset()`: minutes to add to local time to get UTC. */
  offsetMinutes: number;
}

interface SampleTask {
  key: string;
  title: string;
  quadrant: QuadrantId;
  status?: TaskStatus;
  /** Days from today. */
  deadline?: number;
  est?: number;
  repeats?: Recurrence;
  notes?: string;
}

interface SampleSlot {
  task: string;
  /** Days from today, local wall-clock start, length in minutes. */
  day: number;
  at: string;
  minutes: number;
  recurrence?: Recurrence;
}

const TASKS: SampleTask[] = [
  // Inbox: two captures waiting, so the Triage button shows.
  {
    key: "club",
    title: "Reply to the robotics club about Friday",
    quadrant: 0,
  },
  { key: "desk", title: "Look into a standing desk", quadrant: 0 },
  // 1 · Do
  {
    key: "slides",
    title: "Finish the slides for the team presentation",
    quadrant: 1,
    status: "in_progress",
    deadline: 0,
    est: 45,
    notes:
      "Five slides at most: the problem, a live demo, results, next steps.",
  },
  {
    key: "lab",
    title: "Finish lab report 4",
    quadrant: 1,
    deadline: 1,
    est: 90,
    notes:
      "- [x] Results table\n- [ ] Discussion\n- [ ] Check the units in figure 3",
  },
  {
    key: "form",
    title: "Submit the scholarship form",
    quadrant: 1,
    status: "done",
    deadline: -1,
    est: 20,
  },
  // 2 · Schedule
  {
    key: "midterm",
    title: "Study for the algorithms midterm",
    quadrant: 2,
    deadline: 9,
    est: 120,
    notes: "Graphs, dynamic programming, greedy proofs. Past papers first.",
  },
  { key: "run", title: "Morning run", quadrant: 2, est: 30, repeats: "daily" },
  {
    key: "review",
    title: "Plan next week",
    quadrant: 2,
    est: 30,
    repeats: "weekly",
  },
  {
    key: "read",
    title: "Read chapter 3 of the systems design book",
    quadrant: 2,
    est: 60,
  },
  // 3 · Delegate
  {
    key: "ta",
    title: "Ask the TA about the grading rubric",
    quadrant: 3,
    deadline: 2,
    est: 10,
  },
  {
    key: "room",
    title: "Book the meeting room for Thursday",
    quadrant: 3,
    deadline: 3,
    est: 5,
  },
  // 4 · Delete
  { key: "photos", title: "Sort old phone screenshots", quadrant: 4 },
  { key: "feed", title: "Catch up on every group chat", quadrant: 4 },
];

const SLOTS: SampleSlot[] = [
  { task: "run", day: -6, at: "06:30", minutes: 30, recurrence: "daily" },
  { task: "slides", day: 0, at: "10:00", minutes: 45 },
  { task: "lab", day: 0, at: "13:00", minutes: 90 },
  { task: "midterm", day: 1, at: "09:00", minutes: 120 },
  { task: "midterm", day: 3, at: "19:00", minutes: 120 },
  { task: "review", day: -2, at: "18:00", minutes: 30, recurrence: "weekly" },
];

/** Days (from today) the morning run was checked off. */
const RUN_DONE = [-6, -5, -4, -2, -1];

const WELCOME_NOTE = `This is a guest demo: a private sample workspace, made just for you. Nobody else can see it, and it's deleted ${GUEST_LIFETIME_DAYS} days after you open it.

Things to try:

- Triage (the yellow button): sort the two Inbox tasks into a quadrant.
- Drag a task to another quadrant on the Matrix.
- Click a task's empty time (--:--) to give it a slot, then open the Calendar.
- Tick Morning run off for today in the Routines lane.
- Search tasks and notes with Ctrl K (⌘K on a Mac).

Like it? Choose Create an account in the strip at the top to start your own (this sample data stays behind). Or choose Leave demo to go back to the homepage.`;

/** yyyy-mm-dd plus `days`, in calendar terms (no time zone involved). */
export function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** The UTC instant of local wall-clock `at` on `today + days`. */
export function localInstant(
  clock: DemoClock,
  days: number,
  at: string,
): string {
  const [y, m, d] = clock.today.split("-").map(Number);
  const [hh, mm] = at.split(":").map(Number);
  const localAsUtc = Date.UTC(y, m - 1, d + days, hh, mm);
  return new Date(localAsUtc + clock.offsetMinutes * 60_000).toISOString();
}

/**
 * Reads the visitor's clock from the demo form. Anything missing or out of
 * range falls back to UTC today, so a bad value can't break the sign-in.
 */
export function parseDemoClock(
  today: unknown,
  offset: unknown,
  now = new Date(),
): DemoClock {
  const fallback = now.toISOString().slice(0, 10);
  const validDate =
    typeof today === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(today) &&
    shiftDate(today, 0) === today &&
    // Within two days of the server's date: any real time zone is.
    Math.abs(Date.parse(today) - Date.parse(fallback)) <= 2 * 86_400_000;
  const minutes = Number(offset);
  const validOffset =
    typeof offset === "string" &&
    offset.trim() !== "" &&
    Number.isInteger(minutes) &&
    minutes >= -14 * 60 &&
    minutes <= 12 * 60;
  return {
    today: validDate ? today : fallback,
    offsetMinutes: validOffset ? minutes : 0,
  };
}

/** The sample workspace as a version-2 backup for `import_backup`. */
export function buildDemoBackup(
  clock: DemoClock,
  newId: () => string = () => crypto.randomUUID(),
  now = new Date(),
) {
  const ids = new Map(TASKS.map((t) => [t.key, newId()]));
  const stamp = now.toISOString();
  const positions = new Map<QuadrantId, number>();

  const tasks = TASKS.map((t, i) => {
    const position = (positions.get(t.quadrant) ?? 0) + POSITION_GAP;
    positions.set(t.quadrant, position);
    return {
      id: ids.get(t.key)!,
      title: t.title,
      notes_md: t.notes ?? null,
      quadrant: t.quadrant,
      status: t.status ?? "open",
      deadline:
        t.deadline === undefined ? null : shiftDate(clock.today, t.deadline),
      est_minutes: t.est ?? null,
      repeats: t.repeats ?? "none",
      position,
      // A second apart, oldest first, so ties keep this order.
      created_at: new Date(
        now.getTime() - (TASKS.length - i) * 1000,
      ).toISOString(),
      updated_at: stamp,
    };
  });

  const scheduled_blocks = SLOTS.map((s) => {
    const start_at = localInstant(clock, s.day, s.at);
    return {
      id: newId(),
      task_id: ids.get(s.task)!,
      start_at,
      end_at: new Date(Date.parse(start_at) + s.minutes * 60_000).toISOString(),
      recurrence: s.recurrence ?? "none",
      repeat_until: null,
      created_at: stamp,
    };
  });

  const task_completions = RUN_DONE.map((day) => ({
    id: newId(),
    task_id: ids.get("run")!,
    occurrence_date: shiftDate(clock.today, day),
    created_at: stamp,
  }));

  const notes = [
    {
      id: newId(),
      title: "Welcome to the demo",
      content_md: WELCOME_NOTE,
      created_at: stamp,
      updated_at: stamp,
    },
  ];

  return {
    version: 2 as const,
    exported_at: stamp,
    tasks,
    scheduled_blocks,
    task_completions,
    notes,
  };
}

export type DemoBackup = ReturnType<typeof buildDemoBackup>;

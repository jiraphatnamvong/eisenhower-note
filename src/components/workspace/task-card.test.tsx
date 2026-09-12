import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import type { Task } from "@/lib/data";
import { useUIStore } from "@/lib/store/ui";

import { TaskCard } from "./task-card";

// TaskCard's done-toggle goes through the data module — mock it so no
// Supabase client is needed.
const updateTaskMock = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock("@/lib/data", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/data")>();
  return { ...actual, updateTask: updateTaskMock };
});

// The scheduled-badge query is irrelevant to these tests.
vi.mock("@/lib/hooks/use-blocks", () => ({
  useBlocks: () => ({ data: [] }),
}));

// Completion hooks mocked: routine check-offs are asserted via the spy.
const completeMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/hooks/use-completions", () => ({
  useCompletions: () => ({ data: [] }),
  useCompleteOccurrence: () => ({ mutate: completeMock }),
  useUncompleteOccurrence: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/lib/hooks/use-future-blocks-toast", () => ({
  useFutureBlocksToast: () => vi.fn(),
}));

afterEach(() => {
  cleanup();
  updateTaskMock.mockClear();
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const baseTask: Task = {
  id: "t1",
  user_id: "u1",
  title: "Fix production bug",
  notes_md: null,
  quadrant: 1,
  status: "open",
  deadline: null,
  est_minutes: 120,
  type: "task",
  repeats: "none",
  position: 0,
  created_at: "2026-09-05T10:00:00Z",
  updated_at: "2026-09-05T10:00:00Z",
};

describe("TaskCard", () => {
  it("renders the title and estimate", () => {
    render(<TaskCard task={baseTask} />, { wrapper });
    expect(screen.getByText("Fix production bug")).toBeInTheDocument();
    expect(screen.getByText(/est\. 2h/)).toBeInTheDocument();
  });

  it("opens the slide-over panel when the card body is clicked", () => {
    render(<TaskCard task={baseTask} />, { wrapper });
    fireEvent.click(
      screen.getByRole("button", { name: /^Fix production bug/ }),
    );
    expect(useUIStore.getState().selectedTaskId).toBe("t1");
  });

  it("checking the checkbox marks the task done (FR-M5)", async () => {
    render(<TaskCard task={baseTask} />, { wrapper });
    fireEvent.click(
      screen.getByRole("checkbox", { name: 'Mark "Fix production bug" done' }),
    );
    await waitFor(() =>
      expect(updateTaskMock).toHaveBeenCalledWith("t1", { status: "done" }),
    );
  });

  it("flags an overdue deadline as urgent", () => {
    render(<TaskCard task={{ ...baseTask, deadline: "2020-01-01" }} />, {
      wrapper,
    });
    const meta = screen.getByText(/overdue/);
    expect(meta.className).toMatch(/text-red-600/);
  });

  it("routine checkbox completes today instead of closing the task (D12)", () => {
    const routine: Task = {
      ...baseTask,
      type: "routine",
      repeats: "daily",
      title: "Take medicine",
    };
    render(<TaskCard task={routine} />, { wrapper });
    fireEvent.click(
      screen.getByRole("checkbox", { name: 'Mark "Take medicine" done today' }),
    );
    expect(completeMock).toHaveBeenCalledWith({
      taskId: "t1",
      date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(updateTaskMock).not.toHaveBeenCalled();
  });
});

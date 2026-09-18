import {
  addTask,
  expect,
  scheduleViaPicker,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

/** Open the calendar page and switch to the week grid. */
async function openWeekView(page: import("@playwright/test").Page) {
  await page
    .getByRole("link", { name: "Calendar", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/calendar/);
  await page.getByRole("radio", { name: "Week view" }).click();
}

test.describe("calendar (M3)", () => {
  test("week view renders with time axis, navigation, and view switcher", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await openWeekView(page);

    await expect(page.getByText(/^Week \d+ · /)).toBeVisible();
    await expect(page.getByText("9:00").first()).toBeVisible();

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("button", { name: "Today" })).toBeEnabled();
    await page.getByRole("button", { name: "Today" }).click();
    await expect(page.getByRole("button", { name: "Today" })).toBeDisabled();

    await page.getByRole("radio", { name: "Day view" }).click();
    await page.getByRole("radio", { name: "Month view" }).click();
    await expect(page.getByText("Mon", { exact: true })).toBeVisible();
  });

  test("scheduling a task with start/end times timeboxes it (FR-C2)", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    await scheduleViaPicker(page, "Write Q3 report", {
      start: "10:00",
      end: "11:00",
    });

    // Block appears on the grid with its time range; card gets the badge.
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toBeVisible();
    await expect(page.getByText("10:00–11:00")).toBeVisible();
    await page
      .getByRole("link", { name: "Matrix", exact: true })
      .first()
      .click();
    await expect(page.getByText(/[A-Z][a-z]{2} 10:00/)).toBeVisible();
  });

  test("unlink removes the block but keeps the task (FR-C4)", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");

    await scheduleViaPicker(page, "Plan offsite", {
      start: "14:00",
      end: "15:00",
    });
    await expect(
      page.getByRole("button", { name: "Scheduled block: Plan offsite" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Scheduled block: Plan offsite" })
      .hover();
    await page.getByRole("button", { name: 'Unlink "Plan offsite"' }).click();

    await expect(
      page.getByRole("button", { name: "Scheduled block: Plan offsite" }),
    ).toHaveCount(0);
    // Task is still in the matrix.
    await page
      .getByRole("link", { name: "Matrix", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("button", { name: /^Plan offsite/ }),
    ).toBeVisible();
  });

  test("deadline tasks appear as markers (FR-C3)", async ({ page }) => {
    await signInAndWipe(page);

    const today = new Date().toISOString().slice(0, 10);
    const lastWeek = new Date(Date.now() - 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);

    // Due today → marker in the current week strip.
    await addTask(page, "Submit tax documents");
    await page.getByRole("button", { name: /^Submit tax documents/ }).click();
    await page.getByLabel("Deadline").fill(today);
    await page.getByRole("button", { name: "Save" }).click();
    // Wait for the sheet to fully close before the next addTask.
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Overdue (due a week ago) → red marker when viewing that week.
    await addTask(page, "File overdue report");
    await page.getByRole("button", { name: /^File overdue report/ }).click();
    await page.getByLabel("Deadline").fill(lastWeek);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await openWeekView(page);

    await expect(
      page.getByText("deadline: Submit tax documents"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await expect(page.getByText("deadline: File overdue report")).toBeVisible();
  });

  test("mobile: schedule picker timeboxes without drag (FR-B4)", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signInAndWipe(page);
    await addTask(page, "Renew passport");

    await scheduleViaPicker(page, "Renew passport", {
      start: "10:00",
      end: "12:00",
    });

    // Saving lands on the calendar page showing the new block (day view on
    // phones).
    await expect(
      page.getByRole("button", { name: "Scheduled block: Renew passport" }),
    ).toBeVisible();
  });
});

test.describe("calendar (D10/D11/D12)", () => {
  test("overlapping blocks render as side-by-side lanes (D10)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Morning run");
    await addTask(page, "Team standup");

    await scheduleViaPicker(page, "Morning run", { start: "09:00" });
    await page
      .getByRole("link", { name: "Matrix", exact: true })
      .first()
      .click();
    await scheduleViaPicker(page, "Team standup", { start: "09:00" });
    // Back on the calendar after saving; switch to the week grid.
    await page.getByRole("radio", { name: "Week view" }).click();
    await expect(
      page.getByRole("button", { name: "Scheduled block: Team standup" }),
    ).toBeVisible();

    // Same time slot → lanes: the two blocks share the column horizontally.
    const a = await page
      .getByRole("button", { name: "Scheduled block: Morning run" })
      .boundingBox();
    const b = await page
      .getByRole("button", { name: "Scheduled block: Team standup" })
      .boundingBox();
    if (!a || !b) throw new Error("bounding boxes missing");
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(10);
  });

  test("done task's block stays, muted, until explicitly removed (D11)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    // Schedule next week so the block is definitely in the future.
    const nextWeek = new Date(Date.now() + 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await scheduleViaPicker(page, "Write Q3 report", { date: nextWeek });

    // Mark done — the block must NOT disappear.
    await page
      .getByRole("link", { name: "Matrix", exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: /^Write Q3 report/ }).click();
    await page.getByRole("button", { name: "Mark done" }).click();

    // D11 toast offers explicit cleanup.
    const toast = page.getByText(/still has scheduled time coming up/);
    await expect(toast).toBeVisible();
    await page.getByRole("button", { name: "Remove future blocks" }).click();

    // The block is gone when viewing next week.
    await openWeekView(page);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toHaveCount(0);
  });

  test("task sheet lists blocks with per-block unlink (D11)", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");
    await scheduleViaPicker(page, "Plan offsite", { start: "14:00" });

    // Clicking a block opens its task sheet.
    await page
      .getByRole("button", { name: "Scheduled block: Plan offsite" })
      .click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Scheduled")).toBeVisible();
    await sheet.getByRole("button", { name: "Unlink block" }).click();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Scheduled block: Plan offsite" }),
    ).toHaveCount(0);
  });
});

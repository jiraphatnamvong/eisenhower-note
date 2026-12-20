import {
  addTask,
  expect,
  goToCalendar,
  localDate,
  scheduleViaPicker,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

/** Open the calendar page and switch to the week grid. */
async function openWeekView(page: import("@playwright/test").Page) {
  await goToCalendar(page);
  await page.getByRole("radio", { name: "Week view" }).click();
}

test.describe("calendar", () => {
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

  test("saving a time stays on the Matrix and shows the plate", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Pay rent");

    await page.getByRole("button", { name: 'Schedule "Pay rent"' }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Date").fill(localDate(1));
    await dialog.getByLabel("Start").fill("10:00");
    await dialog.getByLabel("End").fill("11:00");
    await dialog.getByRole("button", { name: "Save" }).click();

    // The task row on the Matrix now carries the yellow plate…
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^Schedule "Pay rent", .+ 10:00$/ }),
    ).toBeVisible();
    // …and Save didn't take us anywhere.
    expect(new URL(page.url()).pathname).toBe("/matrix");
  });

  test("scheduling a task with start/end times timeboxes it", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    await scheduleViaPicker(page, "Write Q3 report", {
      start: "10:00",
      end: "11:00",
    });
    // The row on the Matrix shows the plate: yellow until 11:00 today,
    // MISSED after that, so the test passes at any hour.
    await expect(
      page.getByRole("button", {
        name: /^Schedule "Write Q3 report", (\w{3} 10:00|missed 10:00 on \w{3})$/,
      }),
    ).toBeVisible();

    // …and the block appears on the calendar with its time range.
    await goToCalendar(page);
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toBeVisible();
    await expect(page.getByText("10:00–11:00")).toBeVisible();
  });

  test("unlink removes the block but keeps the task", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");

    await scheduleViaPicker(page, "Plan offsite", {
      start: "14:00",
      end: "15:00",
    });
    await goToCalendar(page);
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

  test("deadline tasks appear as markers", async ({ page }) => {
    await signInAndWipe(page);

    const today = localDate();
    const lastWeek = localDate(-7);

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

  test("mobile: schedule picker timeboxes without drag", async ({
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

    // The calendar shows the new block (day view on phones).
    await goToCalendar(page);
    await expect(
      page.getByRole("button", { name: "Scheduled block: Renew passport" }),
    ).toBeVisible();
  });
});

test.describe("calendar: lanes and block states", () => {
  test("overlapping blocks render as side-by-side lanes", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Morning run");
    await addTask(page, "Team standup");

    await scheduleViaPicker(page, "Morning run", { start: "09:00" });
    await scheduleViaPicker(page, "Team standup", { start: "09:00" });
    await openWeekView(page);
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

  test("done task's block stays, muted, until explicitly removed", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    // Schedule next week so the block is definitely in the future.
    const nextWeek = localDate(7);
    await scheduleViaPicker(page, "Write Q3 report", { date: nextWeek });

    // Mark done — the block must NOT disappear.
    await page.getByRole("button", { name: /^Write Q3 report/ }).click();
    await page.getByRole("button", { name: "Mark done" }).click();

    // The toast offers an explicit cleanup.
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

  test("task sheet lists blocks with per-block unlink", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");
    await scheduleViaPicker(page, "Plan offsite", { start: "14:00" });
    await goToCalendar(page);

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

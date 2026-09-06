import type { Page } from "@playwright/test";

import {
  addTask,
  expect,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("calendar (M3)", () => {
  test("week view renders with time axis, navigation, and view switcher", async ({
    page,
    isMobile,
  }) => {
    await signInAndWipe(page);

    // On mobile the calendar lives behind the pane switcher.
    if (isMobile) await page.getByRole("radio", { name: "Calendar" }).click();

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

  test("drag a task onto a time slot timeboxes it (FR-C2)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "drag runs on the desktop viewport");
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    const handle = page.getByRole("button", { name: 'Drag "Write Q3 report"' });
    const slot = page.locator('[data-slot-time$=" 10:00"]').first();
    const from = await handle.boundingBox();
    const to = await slot.boundingBox();
    if (!from || !to) throw new Error("bounding boxes missing");

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 12,
    });
    await page.mouse.up();

    // Block appears on the grid with its time range; card gets the badge.
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toBeVisible();
    await expect(page.getByText("10:00–11:00")).toBeVisible();
    await expect(page.getByText(/📅 .+ 10:00/)).toBeVisible();
  });

  test("unlink removes the block but keeps the task (FR-C4)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");

    const handle = page.getByRole("button", { name: 'Drag "Plan offsite"' });
    const slot = page.locator('[data-slot-time$=" 14:00"]').first();
    const from = await handle.boundingBox();
    const to = await slot.boundingBox();
    if (!from || !to) throw new Error("bounding boxes missing");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 12,
    });
    await page.mouse.up();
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
    await expect(
      page.getByRole("button", { name: /^Plan offsite/ }),
    ).toBeVisible();
  });

  test("deadline tasks appear as markers (FR-C3)", async ({
    page,
    isMobile,
  }) => {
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

    // Overdue (due a week ago) → red ⚠ marker when viewing that week.
    await addTask(page, "File overdue report");
    await page.getByRole("button", { name: /^File overdue report/ }).click();
    await page.getByLabel("Deadline").fill(lastWeek);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // On mobile the calendar lives behind the pane switcher.
    if (isMobile) await page.getByRole("radio", { name: "Calendar" }).click();

    await expect(
      page.getByText("deadline: Submit tax documents"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await expect(
      page.getByText("⚠ deadline: File overdue report"),
    ).toBeVisible();
  });

  test("mobile: schedule picker timeboxes without drag (FR-B4)", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signInAndWipe(page);
    await addTask(page, "Renew passport");

    await page
      .getByRole("button", { name: 'Schedule "Renew passport"' })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel("Duration").click();
    await page.getByRole("option", { name: "2h" }).click();
    await page.getByRole("button", { name: "Save" }).click();

    // Picker switches to the calendar tab showing the new block.
    await expect(
      page.getByRole("button", { name: "Scheduled block: Renew passport" }),
    ).toBeVisible();
  });
});

async function dragTaskToSlot(page: Page, title: string, hour: number) {
  const handle = page.getByRole("button", { name: `Drag "${title}"` });
  const slot = page.locator(`[data-slot-time$=" ${hour}:00"]`).first();
  const from = await handle.boundingBox();
  const to = await slot.boundingBox();
  if (!from || !to) throw new Error("bounding boxes missing");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
}

test.describe("calendar (D10/D11/D12)", () => {
  test("overlapping blocks render as side-by-side lanes (D10)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Morning run");
    await addTask(page, "Team standup");

    await dragTaskToSlot(page, "Morning run", 9);
    await expect(
      page.getByRole("button", { name: "Scheduled block: Morning run" }),
    ).toBeVisible();
    await dragTaskToSlot(page, "Team standup", 9);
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
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await dragTaskToSlot(page, "Write Q3 report", 10);
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toBeVisible();

    // Mark done — the block must NOT disappear.
    await page.getByRole("button", { name: /^Write Q3 report/ }).click();
    await page.getByRole("button", { name: "✓ Mark done" }).click();
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toBeVisible();

    // D11 toast offers explicit cleanup.
    const toast = page.getByText(/still has scheduled time coming up/);
    await expect(toast).toBeVisible();
    await page.getByRole("button", { name: "Remove future blocks" }).click();
    await expect(
      page.getByRole("button", { name: "Scheduled block: Write Q3 report" }),
    ).toHaveCount(0);
  });

  test("task sheet lists blocks with per-block unlink (D11)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");
    await dragTaskToSlot(page, "Plan offsite", 14);

    await page.getByRole("button", { name: /^Plan offsite/ }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Scheduled")).toBeVisible();
    await sheet.getByRole("button", { name: "Unlink block" }).click();
    await expect(
      page.getByRole("button", { name: "Scheduled block: Plan offsite" }),
    ).toHaveCount(0);
  });
});

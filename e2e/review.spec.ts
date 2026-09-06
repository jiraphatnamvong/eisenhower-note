import type { Page } from "@playwright/test";

import {
  addTask,
  expect,
  goToReview,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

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

test.describe("weekly review (FR-R1/R2)", () => {
  test("shows the dashboard with week navigation and empty state", async ({
    page,
  }) => {
    await signInAndWipe(page);

    await goToReview(page);
    await expect(page).toHaveURL(/\/review/);
    await expect(page.getByText(/Week of/)).toBeVisible();
    await expect(page.getByText("Nothing scheduled this week")).toBeVisible();

    await page.getByRole("button", { name: "Previous week" }).click();
    await expect(page.getByRole("button", { name: "This week" })).toBeVisible();
    await page.getByRole("button", { name: "This week" }).click();
  });

  test("scheduled hours and Q2 score reflect blocks (FR-R1/R2)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "drag runs on the desktop viewport");
    await signInAndWipe(page);

    // Q2 task scheduled for 1h this week.
    await addTask(page, "Deep work block");
    await page.getByRole("button", { name: /^Deep work block/ }).click();
    await page.getByRole("combobox", { name: "Quadrant" }).click();
    await page.getByRole("option", { name: "2 · Schedule" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await dragTaskToSlot(page, "Deep work block", 10);

    await goToReview(page);
    await expect(page.getByText("100%")).toBeVisible(); // all time is Q2
    await expect(page.getByText("Q2 Schedule")).toBeVisible();
    await expect(page.getByText(/Completed: 0/)).toBeVisible();
  });

  test("score tooltip documents the definition", async ({ page }) => {
    await signInAndWipe(page);
    await goToReview(page);
    await page
      .getByRole("button", { name: "What is the Q2 Focus Score?" })
      .click();
    await expect(page.getByText(/important but not urgent work/)).toBeVisible();
  });
});

test.describe("export (FR-P1, FR-C6)", () => {
  test("JSON, Markdown and ICS downloads work", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Exportable task");

    await goToReview(page);

    for (const label of ["JSON", "Markdown", "Calendar (.ics)"]) {
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: label, exact: true }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(
        /^eisenhower-note-\d{4}-\d{2}-\d{2}\.(json|md|ics)$/,
      );
    }
  });
});

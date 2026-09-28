import type { Page } from "@playwright/test";

import {
  addTask,
  expect,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

/** The card body button (not the drag handle / checkbox). */
function card(page: Page, title: string) {
  return page.getByRole("button", { name: new RegExp(`^${title}`) });
}

test.describe("tasks (M1 CRUD)", () => {
  test("quick-add creates a task in the inbox", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Renew passport");

    await expect(card(page, "Renew passport")).toBeVisible();
    await expect(page.getByLabel("Add a task to inbox")).toHaveValue("");
  });

  test("edit sheet moves a task to a quadrant", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    await card(page, "Write Q3 report").click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByRole("combobox", { name: "Quadrant" }).click();
    await page.getByRole("option", { name: "2 · Schedule" }).click();
    await page.getByLabel("Est. duration").click();
    await page.getByRole("option", { name: "1h" }).click();
    await page.getByRole("button", { name: "Save" }).click();

    const q2 = page.getByRole("region", { name: /Quadrant 2/ });
    await expect(
      q2.getByRole("button", { name: /^Write Q3 report/ }),
    ).toBeVisible();
    await expect(q2.getByText(/est\. 1h/)).toBeVisible();
  });

  test("mark done removes the task from the matrix", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Submit taxes");

    await card(page, "Submit taxes").click();
    await page.getByRole("button", { name: "Mark done" }).click();

    await expect(card(page, "Submit taxes")).toHaveCount(0);
  });

  test("mobile shows bottom tab navigation", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signInAndWipe(page);

    await page.getByRole("link", { name: "Calendar", exact: true }).click();
    await expect(page).toHaveURL(/\/calendar/);
    // Phones default to the day agenda (the week grid doesn't fit phones).
    await expect(page.getByRole("radio", { name: "Day view" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.getByRole("link", { name: "Matrix", exact: true }).click();
    await expect(page.getByRole("heading", { name: /Inbox/ })).toBeVisible();
  });
});

test.describe("tasks (M2 matrix core)", () => {
  test("card checkbox marks the task done (FR-M5)", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Book dentist");

    await page
      .getByRole("checkbox", { name: 'Mark "Book dentist" done' })
      .click();

    // Card animates out, then leaves the matrix.
    await expect(card(page, "Book dentist")).toHaveCount(0);
  });

  test("status can start in_progress from the sheet (FR-M5)", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Fix login bug");

    await card(page, "Fix login bug").click();
    const toggle = page.getByRole("radio", { name: "Status: in progress" });
    await toggle.click();

    // The sheet stays open; the segmented control reflects the new status.
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(card(page, "Fix login bug")).toBeVisible();
    await card(page, "Fix login bug").click();
    await expect(
      page.getByRole("dialog").getByRole("heading").getByText("In progress"),
    ).toBeVisible();
  });

  test("drag a task from inbox to a quadrant with the mouse (FR-M3)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "mouse drag runs on the desktop viewport");
    await signInAndWipe(page);
    await addTask(page, "Write Q3 report");

    const handle = page.getByRole("button", {
      name: 'Drag "Write Q3 report"',
    });
    const target = page.getByRole("region", { name: /Quadrant 2/ });
    const from = await handle.boundingBox();
    const to = await target.boundingBox();
    if (!from || !to) throw new Error("bounding boxes missing");

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 12,
    });
    await page.mouse.up();

    await expect(
      target.getByRole("button", { name: /^Write Q3 report/ }),
    ).toBeVisible();
  });

  test("keyboard drag: Space lifts, arrows choose a quadrant, Space drops (NFR-4)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInAndWipe(page);
    await addTask(page, "Plan offsite");

    const handle = page.getByRole("button", { name: 'Drag "Plan offsite"' });
    await handle.focus();
    await page.keyboard.press("Space");
    await page.waitForTimeout(250); // lift + measure
    // Containers are ordered inbox → Q1 → Q2 → Q3 → Q4.
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(250);
    await page.keyboard.press("Space");

    await expect(
      page
        .getByRole("region", { name: /Quadrant 1/ })
        .getByRole("button", { name: /^Plan offsite/ }),
    ).toBeVisible();
  });

  test("Q1 overload warning appears above 5 tasks (FR-M6)", async ({
    page,
  }) => {
    await signInAndWipe(page);
    for (let i = 1; i <= 6; i++) {
      await addTask(page, `Urgent thing ${i}`);
    }
    // Move all six to Q1 via the sheet would be slow — drag one, then check
    // the warning logic through the UI only when the count crosses 5.
    const q1 = page.getByRole("region", { name: /Quadrant 1/ });
    for (let i = 1; i <= 6; i++) {
      await card(page, `Urgent thing ${i}`).click();
      await page.getByRole("combobox", { name: "Quadrant" }).click();
      await page.getByRole("option", { name: "1 · Do" }).click();
      await page.getByRole("button", { name: "Save" }).click();
    }
    await expect(
      q1.getByText(/Q1 has 6 tasks — schedule, delegate, or delete some\?/),
    ).toBeVisible();
  });
});

test.describe("routines (D12)", () => {
  test("routine check-off: done today, stays in matrix", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Take medicine");

    // Convert to a daily routine via the sheet.
    await card(page, "Take medicine").click();
    await page.getByLabel("Type").click();
    await page.getByRole("option", { name: "Routine" }).click();
    await expect(page.getByLabel("Repeats")).toBeVisible();
    await page.getByRole("button", { name: "Save" }).click();

    // Card stays; check it off for today.
    const checkbox = page.getByRole("checkbox", {
      name: 'Mark "Take medicine" done today',
    });
    await checkbox.click();
    await expect(card(page, "Take medicine").getByText("today")).toBeVisible();
    await expect(card(page, "Take medicine")).toBeVisible();
  });

  test("ending a routine asks for confirmation, and it can be reopened", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await addTask(page, "Water plants");

    await card(page, "Water plants").click();
    await page.getByLabel("Type").click();
    await page.getByRole("option", { name: "Routine" }).click();
    await page.getByRole("button", { name: "Save" }).click();

    // Tasks have no Archive any more; routines are ended instead.
    await card(page, "Water plants").click();
    await expect(page.getByRole("button", { name: "Archive" })).toHaveCount(0);
    await page.getByRole("button", { name: "End routine" }).click();
    const confirm = page.getByRole("dialog", { name: "End this routine?" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Cancel" }).click();
    // Cancel closes the dialog without ending it; the sheet stays open.
    await expect(confirm).toHaveCount(0);

    // Confirming ends it: the sheet closes and the card leaves the matrix.
    await page.getByRole("button", { name: "End routine" }).click();
    await confirm.getByRole("button", { name: "End routine" }).click();
    await expect(card(page, "Water plants")).toHaveCount(0);

    // It's still findable, marked as ended, and Reopen brings it back.
    await page.keyboard.press("Control+K");
    await page
      .getByPlaceholder("Search tasks, notes, or type a command…")
      .fill("Water plants");
    await page.getByRole("option", { name: /Water plants.*ended/ }).click();
    await page.getByRole("button", { name: "Reopen" }).click();
    await expect(card(page, "Water plants")).toBeVisible();
  });

  test("permanent delete asks for confirmation (D12)", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Read newsletter");

    await card(page, "Read newsletter").click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(/Permanently delete this task/)).toBeVisible();
    await page.getByRole("button", { name: "Delete forever" }).click();
    await expect(card(page, "Read newsletter")).toHaveCount(0);
  });
});

import { loadEnvConfig } from "@next/env";
import { expect, test, type Page } from "@playwright/test";

loadEnvConfig(process.cwd());

const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

const PASSWORD = "e2e-test-password-123";

/** Fresh account per test so the matrix starts empty. */
async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function addTask(page: Page, title: string) {
  await page.getByLabel("Add a task to inbox").fill(title);
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: `Drag "${title}"` }),
  ).toBeVisible();
}

/** The card body button (not the drag handle / checkbox). */
function card(page: Page, title: string) {
  return page.getByRole("button", { name: new RegExp(`^${title}`) });
}

test.describe("tasks (M1 CRUD)", () => {
  test("quick-add creates a task in the inbox", async ({ page }) => {
    await signUp(page);
    await addTask(page, "Renew passport");

    await expect(card(page, "Renew passport")).toBeVisible();
    await expect(page.getByLabel("Add a task to inbox")).toHaveValue("");
  });

  test("edit sheet moves a task to a quadrant", async ({ page }) => {
    await signUp(page);
    await addTask(page, "Write Q3 report");

    await card(page, "Write Q3 report").click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByLabel("Quadrant").click();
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
    await signUp(page);
    await addTask(page, "Submit taxes");

    await card(page, "Submit taxes").click();
    await page.getByRole("button", { name: "✓ Mark done" }).click();

    await expect(card(page, "Submit taxes")).toHaveCount(0);
  });

  test("mobile shows Matrix/Calendar tabs", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signUp(page);

    await page.getByRole("tab", { name: "Calendar" }).click();
    await expect(page.getByText("Calendar arrives in M3")).toBeVisible();
    await page.getByRole("tab", { name: "Matrix" }).click();
    await expect(page.getByRole("heading", { name: /Inbox/ })).toBeVisible();
  });
});

test.describe("tasks (M2 matrix core)", () => {
  test("card checkbox marks the task done (FR-M5)", async ({ page }) => {
    await signUp(page);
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
    await signUp(page);
    await addTask(page, "Fix login bug");

    await card(page, "Fix login bug").click();
    await page.getByRole("button", { name: "▶ Start" }).click();

    // Sheet closes; card returns with the in-progress pulse dot.
    await expect(card(page, "Fix login bug")).toBeVisible();
    await card(page, "Fix login bug").click();
    await expect(
      page.getByRole("dialog").getByText("In progress"),
    ).toBeVisible();
  });

  test("drag a task from inbox to a quadrant with the mouse (FR-M3)", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "mouse drag runs on the desktop viewport");
    await signUp(page);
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
    await signUp(page);
    await addTask(page, "Plan offsite");

    const handle = page.getByRole("button", { name: 'Drag "Plan offsite"' });
    await handle.focus();
    await page.keyboard.press("Space");
    // Containers are ordered inbox → Q1 → Q2 → Q3 → Q4.
    await page.keyboard.press("ArrowRight");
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
    await signUp(page);
    for (let i = 1; i <= 6; i++) {
      await addTask(page, `Urgent thing ${i}`);
    }
    // Move all six to Q1 via the sheet would be slow — drag one, then check
    // the warning logic through the UI only when the count crosses 5.
    const q1 = page.getByRole("region", { name: /Quadrant 1/ });
    for (let i = 1; i <= 6; i++) {
      await card(page, `Urgent thing ${i}`).click();
      await page.getByLabel("Quadrant").click();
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
    await signUp(page);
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
    await expect(page.getByText("✓ today")).toBeVisible();
    await expect(card(page, "Take medicine")).toBeVisible();
  });

  test("archiving a routine asks for confirmation (D12)", async ({ page }) => {
    await signUp(page);
    await addTask(page, "Water plants");

    await card(page, "Water plants").click();
    await page.getByLabel("Type").click();
    await page.getByRole("option", { name: "Routine" }).click();
    await page.getByRole("button", { name: "Save" }).click();

    await card(page, "Water plants").click();
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(
      page.getByRole("alertdialog").getByText("End this routine?"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(card(page, "Water plants")).toBeVisible();

    // Confirming archives it.
    await card(page, "Water plants").click();
    await page.getByRole("button", { name: "Archive" }).click();
    await page.getByRole("button", { name: "End routine" }).click();
    await expect(card(page, "Water plants")).toHaveCount(0);
  });

  test("permanent delete asks for confirmation (D12)", async ({ page }) => {
    await signUp(page);
    await addTask(page, "Read newsletter");

    await card(page, "Read newsletter").click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(/Permanently delete this task/)).toBeVisible();
    await page.getByRole("button", { name: "Delete forever" }).click();
    await expect(card(page, "Read newsletter")).toHaveCount(0);
  });
});

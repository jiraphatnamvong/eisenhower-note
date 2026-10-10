import {
  addTask,
  expect,
  goToDashboard,
  localDate,
  scheduleViaPicker,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("dashboard (status radar)", () => {
  test("shows empty states when nothing is due or scheduled", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await goToDashboard(page);

    await expect(
      page.getByRole("heading", { name: "Due & overdue" }),
    ).toBeVisible();
    await expect(page.getByText("Nothing due this week")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Today at a glance" }),
    ).toBeVisible();
    await expect(page.getByText(/Nothing scheduled today/)).toBeVisible();
  });

  test("due & overdue lists tasks by urgency", async ({ page }) => {
    await signInAndWipe(page);

    const today = localDate();
    const lastWeek = localDate(-7);

    await addTask(page, "Due today task");
    await page.getByRole("button", { name: /^Due today task/ }).click();
    await page.getByLabel("Deadline").fill(today);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await addTask(page, "Overdue task");
    await page.getByRole("button", { name: /^Overdue task/ }).click();
    await page.getByLabel("Deadline").fill(lastWeek);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await goToDashboard(page);
    await expect(
      page.getByRole("heading", { name: "Overdue", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Overdue task/ }),
    ).toBeVisible();
    await expect(page.getByText("Today", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Due today task/ }),
    ).toBeVisible();
  });

  test("today at a glance lists blocks and routine check-offs", async ({
    page,
  }) => {
    await signInAndWipe(page);

    // A routine, checked off from the dashboard.
    await addTask(page, "Take medicine");
    await page.getByRole("button", { name: /^Take medicine/ }).click();
    await page.getByLabel("Type").click();
    await page.getByRole("option", { name: "Routine" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // A block scheduled today. Pass the date: after ~23:00 the picker's
    // default slot moves to tomorrow.
    await addTask(page, "Deep work block");
    await scheduleViaPicker(page, "Deep work block", {
      date: localDate(0),
      start: "10:00",
      end: "11:00",
    });

    await goToDashboard(page);
    await expect(page.getByText("10:00–11:00")).toBeVisible();
    await expect(page.getByText("Deep work block")).toBeVisible();

    const checkbox = page.getByRole("checkbox", {
      name: 'Mark "Take medicine" done today',
    });
    await expect(checkbox).toBeVisible();
    await checkbox.click();
    await expect(checkbox).toBeChecked();
  });
});

test.describe("export", () => {
  test("JSON, Markdown and ICS downloads work", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "Exportable task");

    await goToDashboard(page);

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

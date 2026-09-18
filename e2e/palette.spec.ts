import { expect, signInAndWipe, SUPABASE_READY, test } from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("command palette (FR-P3) + search (FR-N3)", () => {
  test("⌘K opens the palette with actions", async ({ page }) => {
    await signInAndWipe(page);

    await page.keyboard.press("Control+K");
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("option", { name: /New task/ })).toBeVisible();
    await expect(
      page.getByRole("option", { name: /Go to triage/ }),
    ).toBeVisible();

    // Esc closes it.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("search finds a task and opens its sheet", async ({ page }) => {
    await signInAndWipe(page);
    await page.getByLabel("Add a task to inbox").fill("Buy birthday gift");
    await page.keyboard.press("Enter");

    await page.keyboard.press("Control+K");
    await page
      .getByPlaceholder("Search tasks, notes, or type a command…")
      .fill("birthday");
    await page.getByRole("option", { name: /Buy birthday gift/ }).click();

    await expect(page.getByRole("dialog").getByText("Edit task")).toBeVisible();
  });

  test("'Go to triage' action navigates", async ({ page }) => {
    await signInAndWipe(page);
    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /Go to triage/ }).click();
    await expect(page).toHaveURL(/\/triage/);
  });
});

test.describe("theme (FR-P2)", () => {
  test("palette theme toggle switches the html class", async ({ page }) => {
    await signInAndWipe(page);

    // Theme leaks between tests via persisted storageState — assert flips.
    const hasDark = () =>
      page.locator("html").evaluate((el) => el.classList.contains("dark"));
    const wasDark = await hasDark();

    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /theme/ }).click();
    expect(await hasDark()).toBe(!wasDark);

    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /theme/ }).click();
    expect(await hasDark()).toBe(wasDark);
  });

  test("header menu theme toggle persists across reload", async ({ page }) => {
    await signInAndWipe(page);

    // The menu item label depends on the current theme, which leaks between
    // tests via the worker's persisted storageState — assert on the flip.
    const hasDark = () =>
      page.locator("html").evaluate((el) => el.classList.contains("dark"));
    const wasDark = await hasDark();

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: /theme/ }).click();
    expect(await hasDark()).toBe(!wasDark);

    await page.reload();
    expect(await hasDark()).toBe(!wasDark);
  });
});

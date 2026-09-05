import { loadEnvConfig } from "@next/env";
import { expect, test, type Page } from "@playwright/test";

loadEnvConfig(process.cwd());

const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

const PASSWORD = "e2e-test-password-123";

async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test.describe("command palette (FR-P3) + search (FR-N3)", () => {
  test("⌘K opens the palette with actions", async ({ page }) => {
    await signUp(page);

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
    await signUp(page);
    await page.getByLabel("Add a task to inbox").fill("Buy birthday gift");
    await page.keyboard.press("Enter");

    await page.keyboard.press("Control+K");
    await page
      .getByPlaceholder("Search tasks or type a command…")
      .fill("birthday");
    await page.getByRole("option", { name: /Buy birthday gift/ }).click();

    await expect(page.getByRole("dialog").getByText("Edit task")).toBeVisible();
  });

  test("'Go to triage' action navigates", async ({ page }) => {
    await signUp(page);
    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /Go to triage/ }).click();
    await expect(page).toHaveURL(/\/triage/);
  });
});

test.describe("theme (FR-P2)", () => {
  test("palette theme toggle switches the html class", async ({ page }) => {
    await signUp(page);

    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /Dark theme/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.keyboard.press("Control+K");
    await page.getByRole("option", { name: /Light theme/ }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("header menu theme toggle persists across reload", async ({ page }) => {
    await signUp(page);

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: /Dark theme/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});

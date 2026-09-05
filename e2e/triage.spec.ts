import { loadEnvConfig } from "@next/env";
import { expect, test, type Page } from "@playwright/test";

loadEnvConfig(process.cwd());

const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

const PASSWORD = "e2e-test-password-123";

/** Fresh account with two inbox tasks ready to triage. */
async function signUpWithInbox(page: Page, titles: string[]) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/);

  for (const title of titles) {
    await page.getByLabel("Add a task to inbox").fill(title);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: `Drag "${title}"` }),
    ).toBeVisible();
  }
}

test.describe("triage mode (FR-M4)", () => {
  test("keys 1–4 assign quadrants, inbox empties to a completion state", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signUpWithInbox(page, ["Renew passport", "Book dentist"]);

    await page.getByRole("link", { name: /Triage/ }).click();
    await expect(page).toHaveURL(/\/triage/);
    await expect(page.getByText("2 remaining")).toBeVisible();

    // Oldest first.
    await expect(
      page.getByText("Renew passport", { exact: true }),
    ).toBeVisible();
    await page.keyboard.press("2");
    await expect(page.getByText("1 remaining")).toBeVisible();
    await expect(page.getByText("Book dentist", { exact: true })).toBeVisible();
    await page.keyboard.press("4");

    await expect(page.getByText("Inbox zero")).toBeVisible();
    await page.getByRole("link", { name: "Back to workspace" }).click();
    await expect(page).toHaveURL(/\/$/);

    // Tasks landed in their quadrants.
    await expect(
      page
        .getByRole("region", { name: /Quadrant 2/ })
        .getByRole("button", { name: /^Renew passport/ }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: /Quadrant 4/ })
        .getByRole("button", { name: /^Book dentist/ }),
    ).toBeVisible();
  });

  test("Esc exits triage back to the workspace", async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signUpWithInbox(page, ["Plan offsite"]);

    await page.getByRole("link", { name: /Triage/ }).click();
    await expect(page).toHaveURL(/\/triage/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
    // Task is still in the inbox.
    await expect(
      page.getByRole("button", { name: 'Drag "Plan offsite"' }),
    ).toBeVisible();
  });

  test("mobile: tap the big quadrant buttons", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signUpWithInbox(page, ["Reply to vendor"]);

    await page.getByRole("link", { name: /Triage/ }).click();
    await expect(page.getByText("1 remaining")).toBeVisible();
    await page.getByRole("button", { name: /DELEGATE/ }).click();

    await expect(page.getByText("Inbox zero")).toBeVisible();
    await page.getByRole("link", { name: "Back to workspace" }).click();
    await expect(
      page
        .getByRole("region", { name: /Quadrant 3/ })
        .getByRole("button", { name: /^Reply to vendor/ }),
    ).toBeVisible();
  });
});

import type { Page } from "@playwright/test";

import {
  addTask,
  expect,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

/** Clean slate with inbox tasks ready to triage. */
async function signInWithInbox(page: Page, titles: string[]) {
  await signInAndWipe(page);
  for (const title of titles) {
    await addTask(page, title);
  }
}

test.describe("triage mode", () => {
  test("keys 1–4 assign quadrants, inbox empties to a completion state", async ({
    page,
    isMobile,
  }) => {
    test.skip(Boolean(isMobile), "desktop viewport only");
    await signInWithInbox(page, ["Renew passport", "Book dentist"]);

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
    await expect(page).toHaveURL(/\/matrix$/);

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
    await signInWithInbox(page, ["Plan offsite"]);

    await page.getByRole("link", { name: /Triage/ }).click();
    await expect(page).toHaveURL(/\/triage/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/matrix$/);
    // Task is still in the inbox.
    await expect(
      page.getByRole("button", { name: 'Drag "Plan offsite"' }),
    ).toBeVisible();
  });

  test("mobile: tap the big quadrant buttons", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile viewport only");
    await signInWithInbox(page, ["Reply to vendor"]);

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

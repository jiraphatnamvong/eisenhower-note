import { loadEnvConfig } from "@next/env";
import { expect, test } from "@playwright/test";

loadEnvConfig(process.cwd());

const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("homepage (signed out)", () => {
  test("giving the sample task a time commits it", async ({ page }) => {
    await page.goto("/");
    const board = page.getByRole("region", { name: "Today, a sample board" });
    await board
      .getByRole("button", { name: 'Give "Book a dentist appointment" a time' })
      .click();
    await expect(
      page.getByText("“Book a dentist appointment” now leaves at 17:30."),
    ).toBeVisible();
    await expect(board.getByText("Now it has a time")).toBeVisible();
    await expect(
      board.getByRole("button", { name: /Give .* a time/ }),
    ).toHaveCount(0);
  });

  test("Create an account opens sign-up", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Create an account" }).first().click();
    await expect(page).toHaveURL(/\/login\?mode=sign-up/);
    await expect(
      page.getByRole("button", { name: "Create account" }),
    ).toBeVisible();
  });

  test("Try the demo from the homepage opens the sample workspace", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Try the demo" }).first().click();
    await expect(
      page.getByRole("region", { name: "Guest demo" }),
    ).toBeVisible();
    await expect(page.getByText("Finish lab report 4")).toBeVisible();
    // Signed in now: "/" is the Matrix, not the homepage.
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "Decide what matters. Commit time to it.",
      }),
    ).toHaveCount(0);
  });
});

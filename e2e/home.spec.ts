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
    await expect(page).toHaveURL(/\/signup$/);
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
    await expect(page).toHaveURL(/\/matrix$/);
    await expect(page.getByText("Finish lab report 4")).toBeVisible();
    // Signed in now: "/" is still the homepage, offering the way back.
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "Decide what matters. Commit time to it.",
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Open workspace" }).click();
    await expect(page).toHaveURL(/\/matrix$/);
    await expect(page.getByText("Finish lab report 4")).toBeVisible();
  });
});

test.describe("/demo link", () => {
  test("opens the sample workspace, and keeps it on a second visit", async ({
    page,
  }) => {
    await page.goto("/demo");
    await expect(page).toHaveURL(/\/matrix$/);
    await expect(
      page.getByRole("region", { name: "Guest demo" }),
    ).toBeVisible();
    await expect(page.getByText("Finish lab report 4")).toBeVisible();

    // Already a guest: /demo goes back to the same workspace, no new guest.
    await page.goto("/demo");
    await expect(page).toHaveURL(/\/matrix$/);
    await expect(
      page.getByRole("region", { name: "Guest demo" }),
    ).toBeVisible();
  });

  test("shows the error and Try again when the server can't be reached", async ({
    page,
  }) => {
    await page.route("**/demo", (route) =>
      route.request().method() === "POST" ? route.abort() : route.continue(),
    );
    await page.goto("/demo");
    await expect(page.getByText("Could not reach the server.")).toBeVisible();
    await page.unroute("**/demo");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(
      page.getByRole("region", { name: "Guest demo" }),
    ).toBeVisible();
  });
});

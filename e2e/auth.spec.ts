import { loadEnvConfig } from "@next/env";
import { expect, test } from "@playwright/test";

loadEnvConfig(process.cwd());

const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

// These flows need a real Supabase project (docs/SUPABASE_SETUP.md) with the
// 0001_init migration applied. Email confirmation should be disabled for the
// sign-up flow to land directly in the workspace.
test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

const PASSWORD = "e2e-test-password-123";

test.describe("auth", () => {
  test("signed-out visit to / shows the homepage; Sign in → /login", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Decide what matters. Commit time to it.",
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: "Eisenhower Note" }),
    ).toBeVisible();
  });

  test("signed-out visit to another page still redirects to /login", async ({
    page,
  }) => {
    await page.goto("/calendar");
    await expect(page).toHaveURL(/\/login/);
  });

  test("sign up → workspace, sign out → login, sign in → workspace", async ({
    page,
  }) => {
    const email = uniqueEmail();

    await page.goto("/login");
    await page.getByRole("link", { name: "Sign up" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    // If the project enforces email confirmation there is no session yet.
    if (
      await page
        .getByRole("status")
        .isVisible()
        .catch(() => false)
    ) {
      test.skip(true, "email confirmation is enabled on this project");
    }

    await expect(page).toHaveURL(/\/matrix$/);
    await expect(page.getByRole("heading", { name: /Inbox/ })).toBeVisible();

    // Sign out via the header menu.
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);

    // Sign back in.
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/matrix$/);

    // Signed in, "/" is still the homepage, with a way back in.
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Decide what matters. Commit time to it.",
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Open workspace" }).click();
    await expect(page).toHaveURL(/\/matrix$/);
  });

  test("Try the demo → sample workspace, Leave demo → homepage", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Try the demo" }).click();

    await expect(page).toHaveURL(/\/matrix$/);
    const strip = page.getByRole("region", { name: "Guest demo" });
    await expect(strip).toBeVisible();
    // The sample workspace is there: Inbox tasks waiting for triage, a
    // scheduled task in Do, and the welcome note.
    await expect(
      page.getByText("Reply to the robotics club about Friday"),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Triage\s*2/ })).toBeVisible();
    await expect(page.getByText("Finish lab report 4")).toBeVisible();

    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(
      page.getByRole("menuitem", { name: "Leave demo" }),
    ).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Create an account" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await strip.getByRole("button", { name: "Leave demo" }).click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Decide what matters. Commit time to it.",
      }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("a guest can go on to create an account", async ({ page }) => {
    await page.goto("/demo");
    const strip = page.getByRole("region", { name: "Guest demo" });
    await strip.getByRole("button", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByRole("button", { name: "Create account" }),
    ).toBeVisible();
  });

  test("wrong password shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniqueEmail());
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  });

  test("old addresses move permanently to the new ones", async ({
    request,
  }) => {
    for (const [from, to] of [
      ["/welcome", "/"],
      ["/review", "/dashboard"],
      ["/login?mode=sign-up", "/signup"],
    ]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(res.headers()["location"], from).toBe(to);
    }
  });

  test("the homepage is the same page for a signed-out visitor", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open workspace" }),
    ).toHaveCount(0);
  });

  test("the logo on the sign-in page leads to the homepage", async ({
    page,
  }) => {
    for (const from of ["/login", "/signup", "/forgot-password"]) {
      await page.goto(from);
      await page
        .getByRole("link", { name: "Eisenhower Note homepage" })
        .click();
      await expect(page, from).toHaveURL(/\/$/);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Decide what matters. Commit time to it.",
        }),
      ).toBeVisible();
    }
  });
});

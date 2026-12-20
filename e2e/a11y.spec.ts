import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import {
  addTask,
  expect,
  signInAndWipe,
  SUPABASE_READY,
  test,
} from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

async function expectNoSeriousViolations(page: Page, screenName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(
    serious,
    `${screenName}: ${serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodes — ${v.nodes[0]?.target}`).join("; ")}`,
  ).toEqual([]);
}

test.describe("accessibility", () => {
  test.describe("login page (signed out)", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("login page", async ({ page }) => {
      await page.goto("/login");
      await expect(
        page.getByRole("heading", { name: "Eisenhower Note" }),
      ).toBeVisible();
      await expectNoSeriousViolations(page, "login");
    });

    test("sign-up page", async ({ page }) => {
      await page.goto("/signup");
      await expect(
        page.getByRole("button", { name: "Create account" }),
      ).toBeVisible();
      await expectNoSeriousViolations(page, "sign-up");
    });

    test("homepage", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoSeriousViolations(page, "homepage");
    });

    test("guest demo workspace", async ({ page }) => {
      await page.goto("/login");
      await page.getByRole("button", { name: "Try the demo" }).click();
      await expect(
        page.getByRole("region", { name: "Guest demo" }),
      ).toBeVisible();
      await expect(page.getByText("Finish lab report 4")).toBeVisible();
      await expectNoSeriousViolations(page, "guest demo");
    });
  });

  test("workspace", async ({ page }) => {
    await signInAndWipe(page);
    // Seed one task so cards render.
    await addTask(page, "e2e-test-a11y task");
    await expectNoSeriousViolations(page, "workspace");
  });

  test("triage screen", async ({ page }) => {
    await signInAndWipe(page);
    await addTask(page, "e2e-test-a11y triage");
    await page.getByRole("link", { name: /Triage/ }).click();
    await expect(page.getByText("1 remaining")).toBeVisible();
    await expectNoSeriousViolations(page, "triage");
  });

  test("dashboard", async ({ page }) => {
    await signInAndWipe(page);
    await page
      .getByRole("link", { name: "Dashboard", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("heading", { name: "Due & overdue" }),
    ).toBeVisible();
    await expectNoSeriousViolations(page, "dashboard");
  });
});

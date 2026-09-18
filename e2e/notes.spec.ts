import { expect, signInAndWipe, SUPABASE_READY, test } from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("notes", () => {
  test("create, write, autosave persists across reload", async ({ page }) => {
    await signInAndWipe(page);
    await page
      .getByRole("link", { name: "Notes", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/notes/);

    await expect(page.getByText(/No notes yet/)).toBeVisible();
    await page.getByRole("button", { name: "New note" }).first().click();

    await page.getByLabel("Note title").fill("Shopping list");
    await page.getByLabel("Note content").fill("- milk\n- eggs");
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

    await page.reload();
    await page.getByRole("button", { name: /Shopping list/ }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Shopping list");
    await expect(page.getByLabel("Note content")).toHaveValue("- milk\n- eggs");
  });

  test("delete a note returns to the empty state", async ({ page }) => {
    await signInAndWipe(page);
    await page.goto("/notes");

    await page.getByRole("button", { name: "New note" }).first().click();
    await page.getByLabel("Note title").fill("Scratch");
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: "Delete note" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByText(/No notes yet/)).toBeVisible();
  });

  test("palette search finds notes (FR-N3)", async ({ page }) => {
    await signInAndWipe(page);
    await page.goto("/notes");
    await page.getByRole("button", { name: "New note" }).first().click();
    await page.getByLabel("Note title").fill("Packing list");
    await page.getByLabel("Note content").fill("Passport, charger");
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

    await page.keyboard.press("Control+K");
    await page
      .getByPlaceholder("Search tasks, notes, or type a command…")
      .fill("packing");
    await page.getByRole("option", { name: /Packing list/ }).click();

    await expect(page).toHaveURL(/\/notes\?note=/);
    await expect(page.getByLabel("Note content")).toHaveValue(
      "Passport, charger",
    );
  });
});

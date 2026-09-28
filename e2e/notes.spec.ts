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

  test("a note made on another device appears without reloading", async ({
    page,
  }) => {
    await signInAndWipe(page);
    // A second tab stands in for another device on the same account. Like a
    // real second device, it's already listening before anything changes.
    const other = await page.context().newPage();
    const socket = other.waitForEvent("websocket");
    await other.goto("/notes");
    await expect(other.getByText(/No notes yet/)).toBeVisible();
    await (
      await socket
    ).waitForEvent("framereceived", {
      predicate: (frame) =>
        String(frame.payload).includes("Subscribed to PostgreSQL"),
      timeout: 15_000,
    });

    await page.goto("/notes");
    await page.getByRole("button", { name: "New note" }).first().click();
    await page.getByLabel("Note title").fill("From my phone");
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

    // Live sync, no reload: the empty state gives way to the new note.
    await expect(other.getByText(/No notes yet/)).toHaveCount(0, {
      timeout: 10_000,
    });
    await other.close();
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

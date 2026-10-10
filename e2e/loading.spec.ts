import { expect, signInAndWipe, SUPABASE_READY, test } from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

test.describe("loading", () => {
  test("boards show placeholders, not empty states, until tasks load", async ({
    page,
  }) => {
    await signInAndWipe(page);

    // Hold the tasks request until the loading state has been checked.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/rest/v1/tasks*", async (route) => {
      await gate;
      await route.continue();
    });

    await page.reload();
    const doBoard = page.getByRole("region", { name: "Quadrant 1: Do" });
    await expect(doBoard).toHaveAttribute("aria-busy", "true");
    // Nothing loaded yet, so no board may claim to be empty.
    await expect(page.getByText(/^Inbox zero/)).toHaveCount(0);

    release();
    await expect(doBoard).not.toHaveAttribute("aria-busy", "true");
    await expect(page.getByText(/^Inbox zero/)).toBeVisible();
  });
});

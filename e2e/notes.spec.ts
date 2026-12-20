import type { Page } from "@playwright/test";

import { expect, signInAndWipe, SUPABASE_READY, test } from "./fixtures";

test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");

/** How many realtime subscriptions the server has confirmed on this page. */
function countSubscriptions(page: Page): () => number {
  let count = 0;
  page.on("websocket", (socket) =>
    socket.on("framereceived", (frame) => {
      if (String(frame.payload).includes("Subscribed to PostgreSQL")) count++;
    }),
  );
  return () => count;
}

/**
 * Simulate a slow connection for one thing: the server's reply to a channel
 * "leave" arrives 2 seconds late. Until it arrives the old channel still
 * counts as open, which is when a page that subscribes again used to get
 * that closing channel back.
 */
async function slowLeaveAcknowledgements(page: Page) {
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, (socket) => {
    const server = socket.connectToServer();
    const leaveRefs = new Set<string>();
    socket.onMessage((message) => {
      const text = String(message);
      if (text.includes('"phx_leave"')) leaveRefs.add(JSON.parse(text)[1]);
      server.send(message);
    });
    server.onMessage((message) => {
      const text = String(message);
      const ref = text.includes('"phx_reply"') ? JSON.parse(text)[1] : null;
      if (ref !== null && leaveRefs.has(ref)) {
        setTimeout(() => socket.send(message), 2_000);
      } else {
        socket.send(message);
      }
    });
  });
}

async function createNote(page: Page, title: string) {
  await page.goto("/notes");
  await page.getByRole("button", { name: "New note" }).first().click();
  await page.getByLabel("Note title").fill(title);
  await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });
}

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

  test("Preview renders formatting and math, and prices stay text", async ({
    page,
  }) => {
    await signInAndWipe(page);
    await page.goto("/notes");
    await page.getByRole("button", { name: "New note" }).first().click();
    await page.getByLabel("Note title").fill("Stats");
    await page
      .getByLabel("Note content")
      .fill(
        "Reject when $|z| > 1.96$.\n\nLunch was $5 and coffee $3.\n\n- [ ] redo $n = 25$",
      );
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: "Preview" }).click();
    const board = page.getByRole("region", { name: "Notes" });
    // KaTeX loads on demand, then typesets the formulas.
    await expect(board.locator(".katex").first()).toBeVisible();
    await expect(board.locator(".katex")).toHaveCount(2);
    await expect(board.getByText("Lunch was $5 and coffee $3.")).toBeVisible();

    // A tick in Preview edits the text and autosaves.
    await board.getByRole("checkbox").check();
    await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Edit" }).click();
    await expect(page.getByLabel("Note content")).toHaveValue(/- \[x\] redo/);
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
    const subscriptions = countSubscriptions(other);
    await other.goto("/notes");
    await expect(other.getByText(/No notes yet/)).toBeVisible();
    await expect.poll(subscriptions, { timeout: 15_000 }).toBe(1);

    await createNote(page, "From my phone");

    // Live sync, no reload: the empty state gives way to the new note.
    await expect(other.getByText(/No notes yet/)).toHaveCount(0, {
      timeout: 10_000,
    });
    await other.close();
  });

  test("live sync survives a trip to triage and back", async ({ page }) => {
    // Regression: leaving the app shell for /triage and coming back reused a
    // realtime channel that was still closing, so updates silently stopped.
    await signInAndWipe(page);
    const other = await page.context().newPage();
    await slowLeaveAcknowledgements(other);
    const subscriptions = countSubscriptions(other);
    await other.goto("/notes");
    await expect.poll(subscriptions, { timeout: 15_000 }).toBe(1);

    // Client-side navigation only: /triage has no app shell, so the shell's
    // listener unmounts and triage's own one mounts, then the reverse.
    await other.keyboard.press("Control+K");
    await other.getByRole("option", { name: /Go to triage/ }).click();
    await expect(other).toHaveURL(/\/triage/);
    await expect.poll(subscriptions, { timeout: 15_000 }).toBe(2);
    await other.getByRole("link", { name: "Back to workspace" }).click();
    await expect.poll(subscriptions, { timeout: 15_000 }).toBe(3);
    await other
      .getByRole("link", { name: "Notes", exact: true })
      .first()
      .click();
    await expect(other.getByText(/No notes yet/)).toBeVisible();

    await createNote(page, "After triage");
    await expect(other.getByText(/No notes yet/)).toHaveCount(0, {
      timeout: 10_000,
    });
    await other.close();
  });

  test("palette search finds notes", async ({ page }) => {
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

    await expect(page).toHaveURL(/\/notes\/[^/?]+$/);
    await expect(page.getByLabel("Note content")).toHaveValue(
      "Passport, charger",
    );

    // The note's old link (before /notes/<id>) still opens it.
    const id = new URL(page.url()).pathname.split("/").pop();
    await page.goto(`/notes?note=${id}`);
    await expect(page).toHaveURL(new RegExp(`/notes/${id}$`));
    await expect(page.getByLabel("Note content")).toHaveValue(
      "Passport, charger",
    );
  });
});

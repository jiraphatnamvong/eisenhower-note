# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: palette.spec.ts >> theme (FR-P2) >> header menu theme toggle persists across reload
- Location: e2e/palette.spec.ts:56:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('menuitem', { name: /Dark theme/ })

```

# Page snapshot

```yaml
- generic:
  - generic [aria-hidden]:
    - banner:
      - generic:
        - generic: E
        - generic: Eisenhower Note
      - button: New task
      - button:
        - generic: Search…
        - generic: ⌘K
      - link:
        - /url: /review
        - text: Review
      - button [expanded]:
        - generic: E
    - main:
      - region:
        - generic:
          - generic:
            - generic:
              - generic:
                - heading [level=2]: Inbox
                - generic: "0"
              - generic:
                - textbox:
                  - /placeholder: + Add a task… (Enter)
                - paragraph: Inbox zero ✨ — dump a thought above, sort it later.
          - generic:
            - region:
              - generic:
                - heading [level=3]: 1 · Do
                - generic: urgent + important
                - generic: "0"
              - generic:
                - paragraph: Urgent + important. Breathe — nothing on fire.
            - region:
              - generic:
                - heading [level=3]: 2 · Schedule
                - generic: important, not urgent
                - generic: "0"
              - generic:
                - paragraph: Important, not urgent — drag tasks here to protect focus time.
            - region:
              - generic:
                - heading [level=3]: 3 · Delegate
                - generic: urgent, not important
                - generic: "0"
              - generic:
                - paragraph: Urgent but not yours? Park it here to delegate.
            - region:
              - generic:
                - heading [level=3]: 4 · Delete
                - generic: neither
                - generic: "0"
              - generic:
                - paragraph: Neither urgent nor important. Deleting here is a win.
      - region:
        - generic:
          - generic:
            - heading [level=2]: Week 36 · Aug 31–Sep 6, 2026
            - generic:
              - button
              - button [disabled]: Today
              - button
            - radiogroup:
              - radio: Day
              - radio [checked]: Week
              - radio: Month
          - generic:
            - generic:
              - generic: Mon 31
              - generic: Tue 1
              - generic: Wed 2
              - generic: Thu 3
              - generic: Fri 4
              - generic: Sat 5
              - generic: Sun 6
            - generic: all-day
            - region:
              - generic:
                - paragraph: Nothing scheduled — drag a task from the matrix to timebox it.
              - generic:
                - generic:
                  - generic: 6:00
                  - generic: 7:00
                  - generic: 8:00
                  - generic: 9:00
                  - generic: 10:00
                  - generic: 11:00
                  - generic: 12:00
                  - generic: 13:00
                  - generic: 14:00
                  - generic: 15:00
                  - generic: 16:00
                  - generic: 17:00
                  - generic: 18:00
                  - generic: 19:00
                  - generic: 20:00
                  - generic: 21:00
    - generic:
      - heading [level=2]: Command Palette
      - paragraph: Search for a command to run...
  - status
  - region "Notifications alt+T"
  - alert
  - menu "Account menu" [active] [ref=f1e1]:
    - generic [ref=f1e2]: e2e-worker-5@example.com
    - separator [ref=f1e3]
    - menuitem "Weekly review" [ref=f1e4]
    - menuitem "Light theme" [ref=f1e5]
    - separator [ref=f1e6]
    - menuitem "Sign out" [ref=f1e7]
```

# Test source

```ts
  1  | import { expect, signInAndWipe, SUPABASE_READY, test } from "./fixtures";
  2  | 
  3  | test.skip(!SUPABASE_READY, "requires real Supabase credentials in .env.local");
  4  | 
  5  | test.describe("command palette (FR-P3) + search (FR-N3)", () => {
  6  |   test("⌘K opens the palette with actions", async ({ page }) => {
  7  |     await signInAndWipe(page);
  8  | 
  9  |     await page.keyboard.press("Control+K");
  10 |     await expect(page.getByRole("dialog")).toBeVisible();
  11 |     await expect(page.getByRole("option", { name: /New task/ })).toBeVisible();
  12 |     await expect(
  13 |       page.getByRole("option", { name: /Go to triage/ }),
  14 |     ).toBeVisible();
  15 | 
  16 |     // Esc closes it.
  17 |     await page.keyboard.press("Escape");
  18 |     await expect(page.getByRole("dialog")).toHaveCount(0);
  19 |   });
  20 | 
  21 |   test("search finds a task and opens its sheet", async ({ page }) => {
  22 |     await signInAndWipe(page);
  23 |     await page.getByLabel("Add a task to inbox").fill("Buy birthday gift");
  24 |     await page.keyboard.press("Enter");
  25 | 
  26 |     await page.keyboard.press("Control+K");
  27 |     await page
  28 |       .getByPlaceholder("Search tasks or type a command…")
  29 |       .fill("birthday");
  30 |     await page.getByRole("option", { name: /Buy birthday gift/ }).click();
  31 | 
  32 |     await expect(page.getByRole("dialog").getByText("Edit task")).toBeVisible();
  33 |   });
  34 | 
  35 |   test("'Go to triage' action navigates", async ({ page }) => {
  36 |     await signInAndWipe(page);
  37 |     await page.keyboard.press("Control+K");
  38 |     await page.getByRole("option", { name: /Go to triage/ }).click();
  39 |     await expect(page).toHaveURL(/\/triage/);
  40 |   });
  41 | });
  42 | 
  43 | test.describe("theme (FR-P2)", () => {
  44 |   test("palette theme toggle switches the html class", async ({ page }) => {
  45 |     await signInAndWipe(page);
  46 | 
  47 |     await page.keyboard.press("Control+K");
  48 |     await page.getByRole("option", { name: /Dark theme/ }).click();
  49 |     await expect(page.locator("html")).toHaveClass(/dark/);
  50 | 
  51 |     await page.keyboard.press("Control+K");
  52 |     await page.getByRole("option", { name: /Light theme/ }).click();
  53 |     await expect(page.locator("html")).not.toHaveClass(/dark/);
  54 |   });
  55 | 
  56 |   test("header menu theme toggle persists across reload", async ({ page }) => {
  57 |     await signInAndWipe(page);
  58 | 
  59 |     await page.getByRole("button", { name: "Account menu" }).click();
> 60 |     await page.getByRole("menuitem", { name: /Dark theme/ }).click();
     |                                                              ^ Error: locator.click: Test timeout of 30000ms exceeded.
  61 |     await expect(page.locator("html")).toHaveClass(/dark/);
  62 | 
  63 |     await page.reload();
  64 |     await expect(page.locator("html")).toHaveClass(/dark/);
  65 |   });
  66 | });
  67 | 
```
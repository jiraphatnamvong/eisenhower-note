import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

import { E2E_BASE_URL, E2E_PORT } from "./e2e/server";
import { isLocalSupabaseUrl } from "./src/lib/supabase/config";

// The suite signs up test accounts and wipes their data, so it only runs
// against the local Supabase (`npm run db:start`), never a hosted project.
// Checked here, before the build, with the same .env.local the build uses.
loadEnvConfig(process.cwd());
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const isPlaceholder =
  !supabaseUrl ||
  supabaseUrl.includes("placeholder") ||
  supabaseUrl.includes("your-project-ref");
if (!isPlaceholder && !isLocalSupabaseUrl(supabaseUrl)) {
  throw new Error(
    `e2e refused: NEXT_PUBLIC_SUPABASE_URL is ${supabaseUrl}, not the local ` +
      "Supabase. The tests create and wipe accounts. Point .env.local at " +
      "http://127.0.0.1:54321 (npm run db:start) and run them again.",
  );
}

export default defineConfig({
  testDir: "./e2e",
  // Checks the server on E2E_BASE_URL is this app before any test runs.
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  retries: 2,
  reporter: "list",
  use: {
    baseURL: E2E_BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    // Production build: fast + deterministic (dev-server compiles caused
    // flaky timeouts under parallel load).
    // Port: E2E_PORT (e2e/server.ts), 3000 by default.
    command: `npm run build && npm run start -- -p ${E2E_PORT}`,
    url: E2E_BASE_URL,
    // Without CI a running server on the port is reused; the global setup
    // refuses it if it isn't this app. The Supabase guard above only reads
    // .env.local, so restart that server after changing .env.local.
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

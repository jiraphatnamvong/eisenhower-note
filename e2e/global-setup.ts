import { APP_NAME, E2E_BASE_URL, E2E_PORT } from "./server";

/**
 * Runs once the server is up (Playwright starts `webServer` first), before
 * any test. Without CI=1 Playwright reuses whatever already answers on the
 * port, which may be another project's dev server: the tests would then
 * click around the wrong app. Refuse unless the server is this app.
 */
export default async function globalSetup() {
  const name = await fetch(`${E2E_BASE_URL}/manifest.webmanifest`)
    .then((res) => (res.ok ? res.json() : null))
    .then((manifest: { name?: string } | null) => manifest?.name ?? null)
    .catch(() => null);

  if (name !== APP_NAME) {
    throw new Error(
      `e2e refused: ${E2E_BASE_URL} isn't ${APP_NAME}` +
        (name ? ` (it is "${name}")` : "") +
        `. Another app may be using port ${E2E_PORT}: stop it, or pick a ` +
        `free port with E2E_PORT (PowerShell: $env:E2E_PORT=${E2E_PORT + 100}).`,
    );
  }
}

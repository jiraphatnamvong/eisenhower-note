/**
 * The one place the e2e suite's address is set. E2E_PORT picks the port
 * (default 3000), e.g. `$env:E2E_PORT=3100` when another project's server
 * already holds 3000. The config, the fixtures and the global setup all
 * read it from here, so every test goes to the same server.
 */
function readPort(raw: string | undefined): number {
  if (raw === undefined || raw === "") return 3000;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`E2E_PORT must be a port number, got "${raw}".`);
  }
  return port;
}

export const E2E_PORT = readPort(process.env.E2E_PORT);
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;

/** What the app's manifest calls it: how the global setup recognises it. */
export const APP_NAME = "Eisenhower Note";

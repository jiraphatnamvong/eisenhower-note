// @vitest-environment node
import { describe, expect, it } from "vitest";

import { MIGRATION_PROBES } from "../../scripts/migration-probes.mts";

import { createDb, migrationFiles } from "./db";

// After migrations up to N, every probe for ≤ N says applied and every probe
// for > N says not applied. This is what lets scripts/migrate.mjs record
// hand-applied migrations instead of running them twice.
describe("migration probes", () => {
  const versions = migrationFiles().map((f) => f.slice(0, 4));

  it("has a probe for every migration", () => {
    expect(Object.keys(MIGRATION_PROBES).sort()).toEqual(versions);
  });

  it.each(["0000", ...versions])(
    "are exact after migrations up to %s",
    async (upTo) => {
      const db = await createDb({ upTo: `${upTo}_~` });
      const seen: Record<string, boolean> = {};
      for (const version of versions) {
        const { rows } = await db.query<{ applied: boolean }>(
          MIGRATION_PROBES[version],
        );
        seen[version] = rows[0].applied;
      }
      expect(seen).toEqual(
        Object.fromEntries(versions.map((v) => [v, v <= upTo])),
      );
    },
  );
});

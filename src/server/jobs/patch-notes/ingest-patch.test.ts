import { parsePatch } from "@/server/providers/activision-patch-notes/parse-patch";
import type { ParsedPatch } from "@/server/providers/patch-notes";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ingestPatch } from "./ingest-patch";
import type {
  BalanceChangeRow,
  PatchIngestionRepository,
  PatchRow,
} from "./types";

const url =
  "https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes";
const patch = parsePatch(
  readFileSync(
    new URL(
      "../../providers/activision-patch-notes/__fixtures__/patch-page.html",
      import.meta.url,
    ),
    "utf8",
  ),
  url,
);

// In-memory repository with the same replace-per-patch behavior as the real one.
function fakeRepository(knownSlugs: string[]) {
  const patches = new Map<string, { id: string; row: PatchRow }>();
  const changes = new Map<string, BalanceChangeRow[]>();
  const repository: PatchIngestionRepository = {
    async findWeaponIdsBySlug(_game, slugs) {
      return new Map(
        slugs
          .filter((slug) => knownSlugs.includes(slug))
          .map((slug) => [slug, `id-${slug}`]),
      );
    },
    async savePatchWithChanges(row, rows) {
      const existing = patches.get(row.slug);
      const id = existing?.id ?? `patch-${patches.size + 1}`;

      patches.set(row.slug, { id, row });
      changes.set(id, rows);

      return { patchId: id, created: !existing };
    },
  };

  return { repository, patches, changes };
}

describe("ingestPatch", () => {
  const known = ["axion", "cronen-osprey", "vel-46"];

  it("saves classified changes for known weapons and reports unknown ones", async () => {
    const fake = fakeRepository(known);
    const result = await ingestPatch(patch, { repository: fake.repository });

    expect(result).toMatchObject({
      status: "saved",
      patchSlug: "call-of-duty-mw4-warzone-season-1-reloaded-patch-notes",
      patchCreated: true,
      changesWritten: 3,
      byType: { buff: 1, nerf: 2, mixed: 0, adjusted: 0 },
      unknownWeapons: ["PATRIOT EXAMPLE"],
    });
    expect(result.warnings.join(" ")).toMatch(/PATRIOT EXAMPLE/);

    const rows = fake.changes.get("patch-1") ?? [];

    expect(rows.map((row) => [row.weaponId, row.changeType])).toEqual([
      ["id-axion", "buff"],
      ["id-cronen-osprey", "nerf"],
      ["id-vel-46", "nerf"],
    ]);
    expect(rows[0]).toMatchObject({
      description: "Min Damage 26 → 28; Max Damage Range 54.99 m → 58 m",
      sourceUrl: url,
    });
  });

  it("stores patch data without inventing anything", async () => {
    const fake = fakeRepository(known);

    await ingestPatch(patch, { repository: fake.repository });

    const stored = fake.patches.get(
      "call-of-duty-mw4-warzone-season-1-reloaded-patch-notes",
    )?.row;

    expect(stored).toMatchObject({
      title: "Call of Duty: Warzone Season 1 Reloaded",
      type: "minor",
      version: null,
      sourceUrl: url,
      summary: "3 weapon changes: 1 buff, 2 nerf.",
    });
    expect(stored?.publishedAt.toISOString()).toBe("2026-12-02T00:00:00.000Z");
    expect(stored?.metadata).toMatchObject({ provider: "activision-warzone" });
  });

  it("is idempotent: running the same patch twice gives the same rows", async () => {
    const fake = fakeRepository(known);
    const first = await ingestPatch(patch, { repository: fake.repository });
    const rowsAfterFirst = structuredClone(fake.changes.get("patch-1"));
    const second = await ingestPatch(patch, { repository: fake.repository });

    expect(first).toMatchObject({ patchCreated: true });
    expect(second).toMatchObject({ patchCreated: false, patchId: "patch-1" });
    expect(fake.patches.size).toBe(1);
    expect(fake.changes.get("patch-1")).toEqual(rowsAfterFirst);
  });

  it("skips a patch with no publication date instead of inventing one", async () => {
    const fake = fakeRepository(known);
    const undated: ParsedPatch = { ...patch, publishedAt: null };
    const result = await ingestPatch(undated, { repository: fake.repository });

    expect(result).toMatchObject({ status: "skipped" });
    expect(fake.patches.size).toBe(0);
  });

  it("still saves the patch when no weapon is in the catalog", async () => {
    const fake = fakeRepository([]);
    const result = await ingestPatch(patch, { repository: fake.repository });

    expect(result).toMatchObject({ status: "saved", changesWritten: 0 });
    expect(fake.patches.size).toBe(1);
  });
});

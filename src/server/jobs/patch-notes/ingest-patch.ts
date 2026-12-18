import type { ParsedPatch } from "@/server/providers/patch-notes";
import {
  buildWeaponChanges,
  patchSlugFromUrl,
  patchTypeFromSlug,
} from "./build-balance-changes";
import type {
  BalanceChangeRow,
  BalanceChangeType,
  PatchIngestionRepository,
  PatchRow,
} from "./types";

export type IngestPatchResult =
  | {
      status: "skipped";
      patchSlug: string;
      reason: string;
      warnings: string[];
    }
  | {
      status: "saved";
      patchSlug: string;
      patchId: string;
      patchCreated: boolean;
      changesWritten: number;
      byType: Record<BalanceChangeType, number>;
      /** Weapons named in the patch that are not in the catalog. Never created automatically. */
      unknownWeapons: string[];
      warnings: string[];
    };

type Options = {
  repository: PatchIngestionRepository;
  game?: string;
};

function emptyCounts(): Record<BalanceChangeType, number> {
  return { buff: 0, nerf: 0, mixed: 0, adjusted: 0 };
}

export async function ingestPatch(
  patch: ParsedPatch,
  { repository, game = "warzone" }: Options,
): Promise<IngestPatchResult> {
  const patchSlug = patchSlugFromUrl(patch.url);
  const warnings = [...patch.warnings];

  if (!patchSlug) {
    return {
      status: "skipped",
      patchSlug,
      reason: "Could not derive a slug from the patch URL.",
      warnings,
    };
  }

  // `published_at` is required; a date is never invented.
  if (!patch.publishedAt) {
    return {
      status: "skipped",
      patchSlug,
      reason: "The patch page has no publication date.",
      warnings,
    };
  }

  const { changes } = buildWeaponChanges(patch);
  const weaponIds = await repository.findWeaponIdsBySlug(game, [
    ...new Set(changes.map((change) => change.weaponSlug)),
  ]);

  const rows: BalanceChangeRow[] = [];
  const byType = emptyCounts();
  const unknownWeapons: string[] = [];

  for (const change of changes) {
    const weaponId = weaponIds.get(change.weaponSlug);

    if (!weaponId) {
      if (!unknownWeapons.includes(change.weaponName)) {
        unknownWeapons.push(change.weaponName);
      }
      continue;
    }

    byType[change.changeType] += 1;
    rows.push({
      weaponId,
      changeType: change.changeType,
      description: change.description,
      beforeValue: change.before,
      afterValue: change.after,
      sourceUrl: patch.url,
    });
  }

  if (unknownWeapons.length > 0) {
    warnings.push(
      `Weapons not in the catalog (skipped): ${unknownWeapons.join(", ")}`,
    );
  }

  const summaryParts = (["buff", "nerf", "mixed", "adjusted"] as const)
    .filter((type) => byType[type] > 0)
    .map((type) => `${byType[type]} ${type}`);

  const patchRow: PatchRow = {
    slug: patchSlug,
    title: patch.title,
    version: null,
    type: patchTypeFromSlug(patchSlug),
    summary:
      rows.length > 0
        ? `${rows.length} weapon changes: ${summaryParts.join(", ")}.`
        : null,
    sourceUrl: patch.url,
    publishedAt: new Date(`${patch.publishedAt}T00:00:00.000Z`),
    metadata: {
      provider: "activision-warzone",
      author: patch.author,
      generalWeaponNoteCount: patch.generalWeaponNotes.length,
      unknownWeapons,
      parserWarnings: patch.warnings,
    },
  };

  const saved = await repository.savePatchWithChanges(patchRow, rows);

  return {
    status: "saved",
    patchSlug,
    patchId: saved.patchId,
    patchCreated: saved.created,
    changesWritten: rows.length,
    byType,
    unknownWeapons,
    warnings,
  };
}

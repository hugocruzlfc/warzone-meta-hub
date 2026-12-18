import type {
  BalanceChangeRow,
  PatchIngestionRepository,
  PatchRow,
} from "./types";

/** In-memory repository for tests, with the same replace-per-patch behavior as the real one. */
export function fakePatchRepository(knownSlugs: string[]) {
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

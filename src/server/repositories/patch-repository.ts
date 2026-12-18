import type { Database } from "@/server/db";
import { patches, weaponBalanceChanges, weapons } from "@/server/db/schema";
import type {
  BalanceChangeRow,
  PatchIngestionRepository,
  PatchRow,
} from "@/server/jobs/patch-notes/types";
import { and, eq, inArray } from "drizzle-orm";

export function createPatchIngestionRepository(
  db: Database,
): PatchIngestionRepository {
  return {
    async findWeaponIdsBySlug(game, slugs) {
      if (slugs.length === 0) {
        return new Map();
      }

      const rows = await db
        .select({ id: weapons.id, slug: weapons.slug })
        .from(weapons)
        .where(and(eq(weapons.game, game), inArray(weapons.slug, slugs)));

      return new Map(rows.map((row) => [row.slug, row.id]));
    },

    async savePatchWithChanges(patch: PatchRow, changes: BalanceChangeRow[]) {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: patches.id })
          .from(patches)
          .where(eq(patches.slug, patch.slug))
          .limit(1);

        let patchId: string;

        if (existing) {
          patchId = existing.id;
          await tx
            .update(patches)
            .set({ ...patch, updatedAt: new Date() })
            .where(eq(patches.id, patchId));
        } else {
          const [inserted] = await tx
            .insert(patches)
            .values(patch)
            .returning({ id: patches.id });

          patchId = inserted.id;
        }

        // Replace, don't append: the same patch always yields the same rows.
        await tx
          .delete(weaponBalanceChanges)
          .where(eq(weaponBalanceChanges.patchId, patchId));

        if (changes.length > 0) {
          await tx
            .insert(weaponBalanceChanges)
            .values(changes.map((change) => ({ ...change, patchId })));
        }

        return { patchId, created: !existing };
      });
    },
  };
}

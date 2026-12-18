import type { ChangeEffect } from "./stat-polarity";

export type BalanceChangeType = "buff" | "nerf" | "mixed" | "adjusted";

export type BalanceStatSnapshot = {
  group: string;
  stat: string;
  raw: string;
  value: number | null;
  unit: string | null;
  /** Only present on the `after` snapshot. */
  effect?: ChangeEffect;
};

/** Shape stored in `weapon_balance_changes.before_value` / `after_value`. */
export type BalanceSnapshot = {
  releaseDate: string | null;
  stats: BalanceStatSnapshot[];
};

export type PatchRow = {
  slug: string;
  title: string;
  version: string | null;
  type: "major" | "minor" | "hotfix" | "season";
  summary: string | null;
  sourceUrl: string;
  publishedAt: Date;
  metadata: Record<string, unknown>;
};

export type BalanceChangeRow = {
  weaponId: string;
  changeType: BalanceChangeType;
  description: string;
  beforeValue: BalanceSnapshot;
  afterValue: BalanceSnapshot;
  sourceUrl: string;
};

export interface PatchIngestionRepository {
  /** Maps weapon slug -> id for the weapons that exist in the catalog. */
  findWeaponIdsBySlug(
    game: string,
    slugs: string[],
  ): Promise<Map<string, string>>;
  /**
   * Upserts the patch by slug and replaces all of its balance changes in one
   * transaction, so re-running the same patch gives the same result.
   */
  savePatchWithChanges(
    patch: PatchRow,
    changes: BalanceChangeRow[],
  ): Promise<{ patchId: string; created: boolean }>;
}

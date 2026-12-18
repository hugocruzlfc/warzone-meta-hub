import type {
  ParsedPatch,
  WeaponAdjustment,
} from "@/server/providers/patch-notes";
import { statEffect, statPolarity, type ChangeEffect } from "./stat-polarity";
import type {
  BalanceChangeType,
  BalanceSnapshot,
  BalanceStatSnapshot,
  PatchRow,
} from "./types";

const MAX_STATS_IN_DESCRIPTION = 6;

export function slugifyName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function patchSlugFromUrl(url: string) {
  const segments = new URL(url).pathname.split("/").filter(Boolean);

  return segments[segments.length - 1] ?? "";
}

export function patchTypeFromSlug(slug: string): PatchRow["type"] {
  if (/hotfix/.test(slug)) {
    return "hotfix";
  }

  if (/launch/.test(slug)) {
    return "major";
  }

  if (/reloaded|mid-?season/.test(slug)) {
    return "minor";
  }

  return /season-\d+(-patch-notes)?$/.test(slug) ? "season" : "minor";
}

/**
 * buff/nerf only when every changed stat is understood, or when both a buff
 * and a nerf are certain ("mixed"). Anything else is "adjusted".
 */
export function classifyChange(effects: ChangeEffect[]): BalanceChangeType {
  const known = effects.filter((effect) => effect !== "neutral");
  const hasBuff = known.includes("buff");
  const hasNerf = known.includes("nerf");
  const hasUnknown = known.includes("unknown");

  if (hasBuff && hasNerf) {
    return "mixed";
  }

  if (hasUnknown || known.length === 0) {
    return "adjusted";
  }

  return hasBuff ? "buff" : "nerf";
}

export type WeaponChange = {
  weaponSlug: string;
  weaponName: string;
  changeType: BalanceChangeType;
  description: string;
  before: BalanceSnapshot;
  after: BalanceSnapshot;
};

function describe(
  adjustment: WeaponAdjustment,
  changed: BalanceStatSnapshot[],
  afterStats: BalanceStatSnapshot[],
) {
  const parts = changed
    .slice(0, MAX_STATS_IN_DESCRIPTION)
    .map(
      (before, index) =>
        `${before.stat} ${before.raw} → ${afterStats[index].raw}`,
    );

  if (changed.length > MAX_STATS_IN_DESCRIPTION) {
    parts.push(`+${changed.length - MAX_STATS_IN_DESCRIPTION} more`);
  }

  const extras: string[] = [];

  if (adjustment.notes.length > 0) {
    extras.push("additional adjustments");
  }

  if (adjustment.attachmentChanges.length > 0) {
    extras.push("attachment adjustments");
  }

  if (extras.length > 0) {
    parts.push(`${extras.join(" and ")} listed in the patch notes`);
  }

  return parts.join("; ");
}

/**
 * Turns one weapon's parsed adjustments into a change, or null when nothing
 * actually changed (only "No Change" rows).
 */
export function buildWeaponChange(
  adjustment: WeaponAdjustment,
): WeaponChange | null {
  const changedStats = adjustment.statChanges.filter(
    (change) => change.direction !== "none",
  );
  const hasExtras =
    adjustment.notes.length > 0 || adjustment.attachmentChanges.length > 0;

  if (changedStats.length === 0 && !hasExtras) {
    return null;
  }

  const beforeStats: BalanceStatSnapshot[] = [];
  const afterStats: BalanceStatSnapshot[] = [];
  const effects: ChangeEffect[] = [];

  for (const change of changedStats) {
    const effect = statEffect(
      change.direction,
      statPolarity(change.group, change.stat),
    );

    effects.push(effect);
    beforeStats.push({
      group: change.group,
      stat: change.stat,
      raw: change.before.raw,
      value: change.before.value,
      unit: change.before.unit,
    });
    afterStats.push({
      group: change.group,
      stat: change.stat,
      raw: change.after.raw,
      value: change.after.value,
      unit: change.after.unit,
      effect,
    });
  }

  // Text-only adjustments cannot be classified from numbers.
  if (hasExtras) {
    effects.push("unknown");
  }

  return {
    weaponSlug: slugifyName(adjustment.weaponName),
    weaponName: adjustment.weaponName,
    changeType: classifyChange(effects),
    description: describe(adjustment, beforeStats, afterStats),
    before: { releaseDate: adjustment.releaseDate, stats: beforeStats },
    after: { releaseDate: adjustment.releaseDate, stats: afterStats },
  };
}

export function buildWeaponChanges(patch: ParsedPatch) {
  const changes: WeaponChange[] = [];
  let unchanged = 0;

  for (const adjustment of patch.adjustments) {
    const change = buildWeaponChange(adjustment);

    if (change) {
      changes.push(change);
    } else {
      unchanged += 1;
    }
  }

  return { changes, unchanged };
}

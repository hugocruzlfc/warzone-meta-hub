import { pgEnum } from "drizzle-orm/pg-core";
import { weaponCategories } from "@/lib/weapons";

export const weaponCategoryEnum = pgEnum("weapon_category", weaponCategories);

export const attachmentSlotEnum = pgEnum("attachment_slot", [
  "muzzle",
  "barrel",
  "optic",
  "underbarrel",
  "magazine",
  "rear_grip",
  "stock",
  "laser",
  "ammunition",
  "bolt",
  "trigger",
  "trigger_action",
  "comb",
  "guard",
  "cylinder",
  "fire_mods",
  "conversion_kit",
  "perk",
]);

export const patchTypeEnum = pgEnum("patch_type", [
  "major",
  "minor",
  "hotfix",
  "season",
]);

export const syncStatusEnum = pgEnum("sync_status", [
  "running",
  "succeeded",
  "failed",
  "partially_succeeded",
]);

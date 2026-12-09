import { pgEnum } from "drizzle-orm/pg-core";

export const weaponCategoryEnum = pgEnum("weapon_category", [
  "assault_rifle",
  "submachine_gun",
  "shotgun",
  "light_machine_gun",
  "marksman_rifle",
  "sniper_rifle",
  "pistol",
  "launcher",
  "melee",
]);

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

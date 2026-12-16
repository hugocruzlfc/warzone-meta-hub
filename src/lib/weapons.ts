// Browser-safe weapon constants. This is the single source of truth for weapon
// categories: the database enum (src/server/db/schema/enums.ts) and the client
// schemas (src/features/weapons/schemas.ts) both import from here.
export const weaponCategories = [
  "assault_rifle",
  "submachine_gun",
  "shotgun",
  "light_machine_gun",
  "marksman_rifle",
  "sniper_rifle",
  "pistol",
  "launcher",
  "melee",
] as const;

export type WeaponCategory = (typeof weaponCategories)[number];

export const weaponCategoryLabels: Record<WeaponCategory, string> = {
  assault_rifle: "Assault Rifles",
  submachine_gun: "SMGs",
  shotgun: "Shotguns",
  light_machine_gun: "LMGs",
  marksman_rifle: "Marksman Rifles",
  sniper_rifle: "Sniper Rifles",
  pistol: "Pistols",
  launcher: "Launchers",
  melee: "Melee",
};

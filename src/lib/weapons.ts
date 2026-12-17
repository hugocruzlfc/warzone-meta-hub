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

// Display order for attachment slots. Slots not listed here (the DB enum can
// grow) are shown after these, alphabetically.
const attachmentSlotOrder = [
  "muzzle",
  "barrel",
  "optic",
  "underbarrel",
  "magazine",
  "rear_grip",
  "stock",
  "laser",
  "ammunition",
];

/** "rear_grip" -> "Rear Grip". */
export function formatSnakeCase(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function compareAttachmentSlots(a: string, b: string) {
  const indexA = attachmentSlotOrder.indexOf(a);
  const indexB = attachmentSlotOrder.indexOf(b);

  if (indexA !== -1 || indexB !== -1) {
    return (
      (indexA === -1 ? Infinity : indexA) - (indexB === -1 ? Infinity : indexB)
    );
  }

  return a.localeCompare(b);
}

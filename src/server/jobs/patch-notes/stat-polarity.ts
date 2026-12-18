import type { ChangeDirection } from "@/server/providers/patch-notes";

// Whether an increase of a stat is good for the player. Only stats listed here
// are classified; anything else stays "unknown" and is never guessed.

export type StatPolarity = "higher" | "lower";
export type ChangeEffect = "buff" | "nerf" | "neutral" | "unknown";

const LOWER_IS_BETTER = [
  /\b(recoil|gun kick|view kick|spread|sway|flinch)\b/i,
  /\b(ads|aim down sights?|reload|sprint to fire|draw|swap|equip)\b.*\btime\b/i,
  /\btime\b.*\b(ads|aim down sights?|reload|sprint to fire|draw|swap|equip)\b/i,
];

const HIGHER_IS_BETTER = [
  /damage/i,
  /\b(range|velocity|magazine|ammo|fire rate|rate of fire|rpm|headshot)\b/i,
];

export function statPolarity(group: string, stat: string): StatPolarity | null {
  const label = `${group} ${stat}`;

  if (LOWER_IS_BETTER.some((pattern) => pattern.test(label))) {
    return "lower";
  }

  // Every location modifier is a damage multiplier for a body part.
  if (/location modifiers?/i.test(group)) {
    return "higher";
  }

  return HIGHER_IS_BETTER.some((pattern) => pattern.test(label))
    ? "higher"
    : null;
}

export function statEffect(
  direction: ChangeDirection,
  polarity: StatPolarity | null,
): ChangeEffect {
  if (direction === "none") {
    return "neutral";
  }

  if (direction === "unknown" || polarity === null) {
    return "unknown";
  }

  const increased = direction === "up";

  return increased === (polarity === "higher") ? "buff" : "nerf";
}

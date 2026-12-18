import type { WeaponAdjustment } from "@/server/providers/patch-notes";
import { describe, expect, it } from "vitest";
import {
  buildWeaponChange,
  classifyChange,
  patchSlugFromUrl,
  patchTypeFromSlug,
  slugifyName,
} from "./build-balance-changes";

function stat(
  statName: string,
  before: number,
  after: number,
  group = "Damage Profiles",
) {
  const direction = after > before ? "up" : after < before ? "down" : "none";

  return {
    group,
    stat: statName,
    before: { raw: String(before), value: before, unit: null },
    after: { raw: String(after), value: after, unit: null },
    direction,
    reportedChange: null,
  } as const;
}

function adjustment(overrides: Partial<WeaponAdjustment>): WeaponAdjustment {
  return {
    weaponName: "TEST GUN",
    categoryLabel: "Assault Rifle",
    category: "assault_rifle",
    releaseDate: "2026-12-02",
    statChanges: [],
    notes: [],
    attachmentChanges: [],
    ...overrides,
  };
}

describe("helpers", () => {
  it("slugifies weapon names the way the catalog does", () => {
    expect(slugifyName("CRONEN OSPREY")).toBe("cronen-osprey");
    expect(slugifyName("VEL 46")).toBe("vel-46");
    expect(slugifyName("  Kōga — X  ")).toBe("koga-x");
  });

  it("derives slug and type from the patch URL", () => {
    expect(
      patchSlugFromUrl("https://www.callofduty.com/patchnotes/2026/12/a-b-c/"),
    ).toBe("a-b-c");
    expect(
      patchTypeFromSlug(
        "call-of-duty-mw4-warzone-season-1-reloaded-patch-notes",
      ),
    ).toBe("minor");
    expect(
      patchTypeFromSlug("call-of-duty-mw4-warzone-season-1-patch-notes"),
    ).toBe("season");
    expect(patchTypeFromSlug("warzone-hotfix-notes")).toBe("hotfix");
    expect(patchTypeFromSlug("mw4-warzone-launch-patch-notes")).toBe("major");
  });
});

describe("classifyChange", () => {
  it("is buff or nerf only when everything is understood", () => {
    expect(classifyChange(["buff", "buff", "neutral"])).toBe("buff");
    expect(classifyChange(["nerf"])).toBe("nerf");
  });

  it("is mixed when both a buff and a nerf are certain", () => {
    expect(classifyChange(["buff", "nerf"])).toBe("mixed");
    expect(classifyChange(["buff", "nerf", "unknown"])).toBe("mixed");
  });

  it("is adjusted when something cannot be classified", () => {
    expect(classifyChange(["buff", "unknown"])).toBe("adjusted");
    expect(classifyChange(["unknown"])).toBe("adjusted");
    expect(classifyChange([])).toBe("adjusted");
  });
});

describe("buildWeaponChange", () => {
  it("classifies damage increases as buffs and keeps only changed stats", () => {
    const change = buildWeaponChange(
      adjustment({
        statChanges: [stat("Max Damage", 40, 40), stat("Min Damage", 26, 28)],
      }),
    );

    expect(change).toMatchObject({
      weaponSlug: "test-gun",
      changeType: "buff",
      description: "Min Damage 26 → 28",
    });
    expect(change?.before.stats).toHaveLength(1);
    expect(change?.after.stats[0]).toMatchObject({ effect: "buff", value: 28 });
    expect(change?.after.releaseDate).toBe("2026-12-02");
  });

  it("treats lower-is-better stats correctly", () => {
    const change = buildWeaponChange(
      adjustment({ statChanges: [stat("Recoil", 10, 8, "Stats")] }),
    );

    expect(change?.changeType).toBe("buff");
  });

  it("returns null when nothing actually changed", () => {
    expect(
      buildWeaponChange(
        adjustment({ statChanges: [stat("Max Damage", 40, 40)] }),
      ),
    ).toBeNull();
  });

  it("marks text-only adjustments as adjusted without copying the text", () => {
    const change = buildWeaponChange(
      adjustment({
        notes: ["Gun kick reduced."],
        attachmentChanges: [{ attachment: "X", notes: ["Better."] }],
      }),
    );

    expect(change?.changeType).toBe("adjusted");
    expect(change?.description).toBe(
      "additional adjustments and attachment adjustments listed in the patch notes",
    );
    expect(JSON.stringify(change)).not.toContain("Gun kick reduced");
  });

  it("does not call a change a buff when a stat is not understood", () => {
    const change = buildWeaponChange(
      adjustment({
        statChanges: [
          stat("Min Damage", 26, 28),
          stat("Handling", 1, 2, "Stats"),
        ],
      }),
    );

    expect(change?.changeType).toBe("adjusted");
  });

  it("abbreviates long stat lists", () => {
    const change = buildWeaponChange(
      adjustment({
        statChanges: Array.from({ length: 8 }, (_, index) =>
          stat(`Damage ${index}`, 1, 2),
        ),
      }),
    );

    expect(change?.description.endsWith("+2 more")).toBe(true);
  });
});

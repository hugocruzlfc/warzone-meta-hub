import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PatchParseError, parsePatch } from "./parse-patch";

const html = readFileSync(
  new URL("./__fixtures__/patch-page.html", import.meta.url),
  "utf8",
);
const url = "https://www.callofduty.com/patchnotes/2026/12/example";

describe("parsePatch", () => {
  const patch = parsePatch(html, url);
  const byName = (name: string) =>
    patch.adjustments.find((adjustment) => adjustment.weaponName === name);

  it("reads title, date and author", () => {
    expect(patch.title).toBe("Call of Duty: Warzone Season 1 Reloaded");
    expect(patch.publishedAt).toBe("2026-12-02");
    expect(patch.author).toBe("Raven Software");
  });

  it("finds weapons inside layout tables and plain headings", () => {
    expect(patch.adjustments.map((item) => item.weaponName)).toEqual([
      "AXION",
      "CRONEN OSPREY",
      "VEL 46",
      "PATRIOT EXAMPLE",
    ]);
  });

  it("does not treat new weapons, loadouts or other sections as adjustments", () => {
    const names = patch.adjustments.map((item) => item.weaponName);

    expect(names).not.toContain("JAK EXAMPLE");
    expect(names).not.toContain("Default Loadouts");
    expect(patch.warnings).toEqual([]);
  });

  it("maps categories and dates weapons by their release", () => {
    expect(byName("AXION")).toMatchObject({
      category: "assault_rifle",
      categoryLabel: "Assault Rifle",
      releaseDate: "2026-12-02",
    });
    expect(byName("VEL 46")?.category).toBe("submachine_gun");
    expect(byName("PATRIOT EXAMPLE")?.category).toBe("light_machine_gun");
  });

  it("parses stat rows with numbers, units, direction and reported change", () => {
    const axion = byName("AXION");

    expect(axion?.statChanges).toHaveLength(3);
    expect(axion?.statChanges[0]).toMatchObject({
      group: "Damage Profiles",
      stat: "Max Damage",
      direction: "none",
      reportedChange: "No Change",
    });
    expect(axion?.statChanges[1]).toMatchObject({
      stat: "Min Damage",
      before: { value: 26 },
      after: { value: 28 },
      direction: "up",
    });
    expect(axion?.statChanges[2]).toMatchObject({
      stat: "Max Damage Range",
      before: { value: 54.99, unit: "m" },
      after: { value: 58, unit: "m" },
    });
    expect(byName("CRONEN OSPREY")?.statChanges[0].direction).toBe("down");
  });

  it("uses the table header as the stat group", () => {
    expect(byName("VEL 46")?.statChanges.map((change) => change.group)).toEqual(
      ["Location Modifiers", "Location Modifiers"],
    );
  });

  it("keeps list-only adjustments and attachment changes", () => {
    const patriot = byName("PATRIOT EXAMPLE");

    expect(patriot?.statChanges).toEqual([]);
    expect(patriot?.notes).toEqual([
      "Gun kick reduced.",
      "ADS speed improved.",
    ]);
    expect(patriot?.attachmentChanges).toEqual([
      {
        attachment: "EX 12 Muzzle",
        notes: ["Recoil control benefit improved."],
      },
    ]);
  });

  it("collects changes that apply to every weapon", () => {
    expect(patch.generalWeaponNotes).toEqual([
      "Reduced weapon sway when firing full auto weapons by ~30%.",
    ]);
  });

  it("warns instead of guessing when a row or section is not understood", () => {
    const broken = html.replace(/<td>→<\/td>\s*<td>30<\/td>/, "<td>30</td>");

    expect(broken).not.toBe(html);

    expect(parsePatch(broken, url).warnings[0]).toMatch(
      /unrecognized table row/,
    );
    expect(parsePatch("<main><h1>Empty</h1></main>", url).warnings).toContain(
      "No WEAPONS section found in this patch.",
    );
  });

  it("warns when the numbers contradict the reported direction", () => {
    const contradictory = html.replace("8%↑", "8%↓");

    expect(contradictory).not.toBe(html);

    expect(parsePatch(contradictory, url).warnings[0]).toMatch(
      /numbers go up but the notes say/,
    );
  });

  it("rejects pages without a title", () => {
    expect(() => parsePatch("<main><p>nothing</p></main>", url)).toThrow(
      PatchParseError,
    );
  });
});

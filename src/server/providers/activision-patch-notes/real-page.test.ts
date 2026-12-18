import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePatch } from "./parse-patch";

// Optional check against a real saved page; skipped unless PATCH_NOTES_HTML is set:
//   PATCH_NOTES_HTML=/tmp/patch-page.html pnpm test real-page
const file = process.env.PATCH_NOTES_HTML;

describe.skipIf(!file)("parsePatch on a real saved page", () => {
  it("extracts weapon adjustments without warnings", () => {
    const patch = parsePatch(
      readFileSync(file as string, "utf8"),
      "https://www.callofduty.com/patchnotes/saved-page",
    );

    console.log(
      JSON.stringify(
        {
          title: patch.title,
          publishedAt: patch.publishedAt,
          weapons: patch.adjustments.map((item) => ({
            name: item.weaponName,
            category: item.category,
            releaseDate: item.releaseDate,
            statChanges: item.statChanges.length,
            notes: item.notes.length,
            attachments: item.attachmentChanges.length,
          })),
          generalWeaponNotes: patch.generalWeaponNotes.length,
          warnings: patch.warnings,
        },
        null,
        2,
      ),
    );

    expect(patch.adjustments.length).toBeGreaterThan(0);
  });
});

import type { WeaponCategory } from "@/lib/weapons";
import * as cheerio from "cheerio";
import {
  parsedPatchSchema,
  type AttachmentChange,
  type ChangeDirection,
  type ParsedPatch,
  type StatChange,
  type WeaponAdjustment,
} from "../patch-notes";
import { cleanText, findLongDate, monthDayToIso, parseStatValue } from "./text";

// The patch notes page is parsed as a sequence of blocks (headings, tables,
// lists) in document order, using heading text rather than CSS classes or
// heading levels, which Activision can change. Anything that is not understood
// becomes a warning instead of a guess.

type CheerioNode = Parameters<cheerio.CheerioAPI>[0];

type ListItem = { text: string; children: string[] };

type Block =
  | { kind: "heading"; tag: string; text: string }
  | { kind: "table"; rows: string[][] }
  | { kind: "list"; items: ListItem[] };

export class PatchParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PatchParseError";
  }
}

const CATEGORY_BY_LABEL: Record<string, WeaponCategory> = {
  "assault rifle": "assault_rifle",
  "assault rifles": "assault_rifle",
  smg: "submachine_gun",
  smgs: "submachine_gun",
  "submachine gun": "submachine_gun",
  "submachine guns": "submachine_gun",
  shotgun: "shotgun",
  shotguns: "shotgun",
  lmg: "light_machine_gun",
  lmgs: "light_machine_gun",
  "light machine gun": "light_machine_gun",
  "light machine guns": "light_machine_gun",
  "marksman rifle": "marksman_rifle",
  "marksman rifles": "marksman_rifle",
  "sniper rifle": "sniper_rifle",
  "sniper rifles": "sniper_rifle",
  pistol: "pistol",
  pistols: "pistol",
  launcher: "launcher",
  launchers: "launcher",
  melee: "melee",
};

const RELEASE_HEADING =
  /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+([a-z]+)\s+(\d{1,2})$/i;
const WEAPONS_SECTION = /^weapons?$/i;
const CATEGORY_HEADING = /^(.+?)\s+adjustments$/i;
const NOTES_HEADINGS = /^(additional|weapon)\s+adjustments$/i;
const ATTACHMENT_HEADING = /^attachment\s+adjustments$/i;
const NON_WEAPON_HEADING = /^(new\b.*|default loadouts?)$/i;

function isDataTable($: cheerio.CheerioAPI, table: CheerioNode) {
  return $(table).find("table, h1, h2, h3, h4, h5, h6, ul, ol").length === 0;
}

function extractBlocks($: cheerio.CheerioAPI): Block[] {
  const main = $("main").first();
  const root = main.length ? main : $("body");
  const blocks: Block[] = [];

  root.find("h1, h2, h3, h4, h5, h6, table, ul, ol").each((_, node) => {
    const element = node;
    const $element = $(element);
    const tag = String($element.prop("tagName")).toLowerCase();

    // Content nested in list items or data tables belongs to that block.
    if ($element.closest("li").length > 0 && tag !== "table") {
      return;
    }

    const insideDataTable = $element
      .parents("table")
      .toArray()
      .some((table) => isDataTable($, table));

    if (insideDataTable) {
      return;
    }

    if (tag === "table") {
      // Layout tables (wrapping headings or other tables) are transparent.
      if (!isDataTable($, element)) {
        return;
      }

      const rows = $element
        .find("tr")
        .toArray()
        .map((row) =>
          $(row)
            .children("th, td")
            .toArray()
            .map((cell) => cleanText($(cell).text())),
        );

      blocks.push({ kind: "table", rows });
      return;
    }

    if (tag === "ul" || tag === "ol") {
      if ($element.parents("ul, ol").length > 0) {
        return;
      }

      const items: ListItem[] = $element
        .children("li")
        .toArray()
        .map((li) => {
          const $li = $(li);
          const children = $li
            .find("li")
            .toArray()
            .map((child) =>
              cleanText(
                $(child).clone().children("ul, ol").remove().end().text(),
              ),
            )
            .filter(Boolean);
          const text = cleanText(
            $li.clone().children("ul, ol").remove().end().text(),
          );

          return { text, children };
        })
        .filter((item) => item.text || item.children.length > 0);

      if (items.length > 0) {
        blocks.push({ kind: "list", items });
      }
      return;
    }

    const text = cleanText($element.text());

    if (text) {
      blocks.push({ kind: "heading", tag, text });
    }
  });

  return blocks;
}

function directionOf(
  before: number | null,
  after: number | null,
): ChangeDirection {
  if (before === null || after === null) {
    return "unknown";
  }

  if (after > before) {
    return "up";
  }

  return after < before ? "down" : "none";
}

function reportedDirection(reported: string | null): ChangeDirection | null {
  if (!reported) {
    return null;
  }

  if (/no change/i.test(reported)) {
    return "none";
  }

  if (reported.includes("↑")) {
    return "up";
  }

  return reported.includes("↓") ? "down" : null;
}

function parseStatRows(
  rows: string[][],
  weaponName: string,
  warnings: string[],
): StatChange[] {
  const changes: StatChange[] = [];
  let group = "Stats";

  for (const row of rows) {
    const cells = row.filter(Boolean);

    if (cells.length === 0) {
      continue;
    }

    if (cells.some((cell) => /^pre-?patch$/i.test(cell))) {
      if (!/^pre-?patch$/i.test(cells[0])) {
        group = cells[0];
      }
      continue;
    }

    const arrow = cells.findIndex((cell) => /^(→|->|➜|⟶)$/.test(cell));

    if (arrow < 2 || arrow + 1 >= cells.length) {
      warnings.push(
        `${weaponName}: unrecognized table row "${cells.join(" | ")}"`,
      );
      continue;
    }

    const before = parseStatValue(cells[arrow - 1]);
    const after = parseStatValue(cells[arrow + 1]);
    const reportedChange = cells[arrow + 2] ?? null;
    const direction = directionOf(before.value, after.value);
    const reported = reportedDirection(reportedChange);

    if (reported && direction !== "unknown" && reported !== direction) {
      warnings.push(
        `${weaponName}: "${cells[0]}" numbers go ${direction} but the notes say "${reportedChange}"`,
      );
    }

    changes.push({
      group,
      stat: cells[0],
      before,
      after,
      direction,
      reportedChange,
    });
  }

  return changes;
}

type WeaponDraft = {
  weaponName: string;
  categoryLabel: string | null;
  category: WeaponCategory | null;
  releaseDate: string | null;
  statChanges: StatChange[];
  notes: string[];
  attachmentChanges: AttachmentChange[];
};

export function parsePatch(html: string, url: string): ParsedPatch {
  const $ = cheerio.load(html);
  const blocks = extractBlocks($);
  const warnings: string[] = [];

  const title = blocks.find(
    (block) => block.kind === "heading" && block.tag === "h1",
  );

  if (!title || title.kind !== "heading") {
    throw new PatchParseError("The patch page has no main title (h1).");
  }

  const main = $("main").first();
  const pageText = cleanText((main.length ? main : $("body")).text());
  const publishedAt = findLongDate(pageText);
  const author =
    /\bby\s+([A-Z][\w&.' -]{1,40}?)(?=\s{2,}|\s*$|\s+[A-Z]{3,}|\s+-)/.exec(
      pageText,
    );
  const publishedYear = publishedAt ? Number(publishedAt.slice(0, 4)) : null;

  const adjustments: WeaponAdjustment[] = [];
  const generalWeaponNotes: string[] = [];

  let releaseDate: string | null = null;
  let inWeaponsSection = false;
  let sawWeaponsSection = false;
  let category: { label: string; value: WeaponCategory } | null = null;
  let weapon: WeaponDraft | null = null;
  let listTarget: "notes" | "attachment" = "notes";
  let general = false;

  function finishWeapon() {
    if (!weapon) {
      return;
    }

    if (
      weapon.statChanges.length === 0 &&
      weapon.notes.length === 0 &&
      weapon.attachmentChanges.length === 0
    ) {
      warnings.push(`${weapon.weaponName}: no parsable adjustments found`);
    } else {
      adjustments.push(weapon);
    }

    weapon = null;
    listTarget = "notes";
  }

  for (const block of blocks) {
    if (block.kind === "heading") {
      if (block.tag === "h1") {
        continue;
      }

      if (block.tag === "h2") {
        finishWeapon();
        category = null;
        general = false;

        const release = RELEASE_HEADING.exec(block.text);

        if (release) {
          releaseDate =
            publishedYear === null
              ? null
              : monthDayToIso(release[1], Number(release[2]), publishedYear);
          inWeaponsSection = false;
        } else {
          inWeaponsSection = WEAPONS_SECTION.test(block.text);
          sawWeaponsSection ||= inWeaponsSection;
        }
        continue;
      }

      if (!inWeaponsSection) {
        continue;
      }

      if (ATTACHMENT_HEADING.test(block.text)) {
        listTarget = "attachment";
        continue;
      }

      if (NOTES_HEADINGS.test(block.text)) {
        if (weapon) {
          listTarget = "notes";
        } else {
          general = /^weapon\s+adjustments$/i.test(block.text);
        }
        continue;
      }

      const categoryMatch = CATEGORY_HEADING.exec(block.text);
      const categoryValue = categoryMatch
        ? CATEGORY_BY_LABEL[categoryMatch[1].toLowerCase()]
        : undefined;

      if (categoryMatch && categoryValue) {
        finishWeapon();
        general = false;
        category = { label: categoryMatch[1], value: categoryValue };
        continue;
      }

      if (NON_WEAPON_HEADING.test(block.text)) {
        finishWeapon();
        category = null;
        general = false;
        continue;
      }

      if (category) {
        finishWeapon();
        weapon = {
          weaponName: block.text,
          categoryLabel: category.label,
          category: category.value,
          releaseDate,
          statChanges: [],
          notes: [],
          attachmentChanges: [],
        };
        listTarget = "notes";
      } else {
        general = false;
      }
      continue;
    }

    if (!inWeaponsSection) {
      continue;
    }

    if (block.kind === "table") {
      if (weapon) {
        weapon.statChanges.push(
          ...parseStatRows(block.rows, weapon.weaponName, warnings),
        );
      }
      continue;
    }

    if (weapon) {
      for (const item of block.items) {
        if (listTarget === "attachment") {
          const notes = item.children.length > 0 ? item.children : [item.text];

          weapon.attachmentChanges.push({
            attachment: item.children.length > 0 ? item.text : null,
            notes,
          });
        } else {
          weapon.notes.push(item.text, ...item.children);
        }
      }
    } else if (general) {
      for (const item of block.items) {
        generalWeaponNotes.push(item.text, ...item.children);
      }
    }
  }

  finishWeapon();

  if (!sawWeaponsSection) {
    warnings.push("No WEAPONS section found in this patch.");
  }

  return parsedPatchSchema.parse({
    url,
    title: title.text,
    publishedAt,
    author: author ? cleanText(author[1]) : null,
    generalWeaponNotes: generalWeaponNotes.filter(Boolean),
    adjustments,
    warnings,
  });
}

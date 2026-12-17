import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePatchIndex } from "./parse-index";

const html = readFileSync(
  new URL("./__fixtures__/patch-index.html", import.meta.url),
  "utf8",
);

describe("parsePatchIndex", () => {
  const items = parsePatchIndex(html, "https://www.callofduty.com");

  it("returns only Warzone patch pages, merged by URL", () => {
    expect(items.map((item) => item.url)).toEqual([
      "https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes",
      "https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes",
    ]);
  });

  it("derives a title from the slug when links have no usable text", () => {
    expect(items[0].title).toBe(
      "Call Of Duty Mw4 Warzone Season 1 Reloaded Patch Notes",
    );
    expect(items[0].publishedAt).toBeNull();
  });

  it("reads the date from the link text when present", () => {
    expect(items[1].publishedAt).toBe("2026-11-19");
  });
});

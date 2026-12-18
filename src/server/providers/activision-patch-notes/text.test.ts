import { describe, expect, it } from "vitest";
import {
  cleanText,
  findLongDate,
  monthDayToIso,
  parseStatValue,
  toIsoDate,
} from "./text";

describe("text helpers", () => {
  it("strips spacer characters and collapses whitespace", () => {
    expect(cleanText("  Max\u3164 Damage \n ")).toBe("Max Damage");
    expect(cleanText("\u3164")).toBe("");
  });

  it("parses long dates and rejects impossible ones", () => {
    expect(findLongDate("Posted December 02, 2026 by someone")).toBe(
      "2026-12-02",
    );
    expect(findLongDate("no date here")).toBeNull();
    expect(toIsoDate(2026, 2, 31)).toBeNull();
    expect(monthDayToIso("December", 7, 2026)).toBe("2026-12-07");
    expect(monthDayToIso("Smarch", 7, 2026)).toBeNull();
  });

  it("parses numbers with optional units and keeps the raw text", () => {
    expect(parseStatValue("54.99 m")).toEqual({
      raw: "54.99 m",
      value: 54.99,
      unit: "m",
    });
    expect(parseStatValue("40")).toEqual({ raw: "40", value: 40, unit: null });
    expect(parseStatValue("Fast")).toEqual({
      raw: "Fast",
      value: null,
      unit: null,
    });
  });
});

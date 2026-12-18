// Invisible filler characters (Hangul filler, zero-width, NBSP) are used by the
// patch notes layout as spacer cells; treat them as whitespace.
const FILLERS = /[\u3164\u200b\u200c\u200d\u00a0\ufeff]/g;

export function cleanText(value: string) {
  return value.replace(FILLERS, " ").replace(/\s+/g, " ").trim();
}

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

export const LONG_DATE_PATTERN =
  /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})\b/i;

export function toIsoDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "December 02, 2026" -> "2026-12-02". Finds the first date inside the text. */
export function findLongDate(text: string) {
  const match = LONG_DATE_PATTERN.exec(text);

  if (!match) {
    return null;
  }

  return toIsoDate(
    Number(match[3]),
    MONTHS[match[1].toLowerCase()],
    Number(match[2]),
  );
}

/** "December 7" + a year -> "2026-12-07". */
export function monthDayToIso(monthName: string, day: number, year: number) {
  const month = MONTHS[monthName.toLowerCase()];

  return month ? toIsoDate(year, month, day) : null;
}

/** "54.99 m" -> { value: 54.99, unit: "m" }. Anything else keeps only `raw`. */
export function parseStatValue(raw: string) {
  const text = cleanText(raw);
  const match = /^(-?\d+(?:\.\d+)?)\s*([a-zA-Z/%]+)?$/.exec(text);

  return {
    raw: text,
    value: match ? Number(match[1]) : null,
    unit: match?.[2] ?? null,
  };
}

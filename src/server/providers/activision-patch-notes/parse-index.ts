import * as cheerio from "cheerio";
import { patchListItemSchema, type PatchListItem } from "../patch-notes";
import { cleanText, findLongDate } from "./text";

const PATCH_PATH = /\/patchnotes\/(\d{4})\/(\d{2})\/([a-z0-9-]+)\/?$/i;

function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Lists Warzone patch note pages from the patch notes index. The same patch is
 * linked several times (card, title, "past patch notes"), so links are merged
 * by URL, keeping the most descriptive link text.
 */
export function parsePatchIndex(
  html: string,
  baseUrl: string,
): PatchListItem[] {
  const $ = cheerio.load(html);
  const byUrl = new Map<string, PatchListItem>();

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href");

    if (!href) {
      return;
    }

    let url: URL;

    try {
      url = new URL(href, baseUrl);
    } catch {
      return;
    }

    const match = PATCH_PATH.exec(url.pathname);

    if (!match || !match[3].includes("warzone")) {
      return;
    }

    url.hash = "";
    url.search = "";

    const key = url.toString();
    const text = cleanText($(element).text());
    // Image-only links and links whose text is the path itself are not titles.
    const usableText = text && !text.startsWith("/") ? text : "";
    const existing = byUrl.get(key);
    const title = usableText || existing?.title || titleFromSlug(match[3]);
    const publishedAt =
      findLongDate(usableText) ?? existing?.publishedAt ?? null;

    byUrl.set(key, {
      url: key,
      title:
        existing && existing.title.length > title.length
          ? existing.title
          : title,
      publishedAt,
    });
  });

  return [...byUrl.values()].map((item) => patchListItemSchema.parse(item));
}

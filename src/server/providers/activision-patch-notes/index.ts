import type {
  ParsedPatch,
  PatchListItem,
  PatchNotesProvider,
} from "../patch-notes";
import { parsePatchIndex } from "./parse-index";
import { parsePatch } from "./parse-patch";
import { isPathAllowed, parseRobotsTxt } from "./robots";

export const ACTIVISION_PATCH_NOTES_ORIGIN = "https://www.callofduty.com";
export const ACTIVISION_PATCH_NOTES_INDEX = `${ACTIVISION_PATCH_NOTES_ORIGIN}/patchnotes`;
export const ACTIVISION_SOURCE_SLUG = "activision-warzone";
export const DEFAULT_USER_AGENT =
  "WarzoneMetaHubBot/0.1 (+https://github.com/hugocruzlfc/warzone-meta-hub)";

export class RobotsDisallowedError extends Error {
  constructor(path: string) {
    super(`robots.txt disallows fetching ${path}`);
    this.name = "RobotsDisallowedError";
  }
}

type Options = {
  fetch?: typeof fetch;
  userAgent?: string;
  timeoutMs?: number;
};

export function createActivisionPatchNotesProvider(
  options: Options = {},
): PatchNotesProvider {
  const fetchImpl = options.fetch ?? fetch;
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  const timeoutMs = options.timeoutMs ?? 15_000;
  let robotsRules: ReturnType<typeof parseRobotsTxt> | null = null;

  async function request(url: string, accept: string) {
    try {
      return await fetchImpl(url, {
        headers: { "User-Agent": userAgent, Accept: accept },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const cause =
        error instanceof Error && error.cause instanceof Error
          ? error.cause.message
          : error instanceof Error
            ? error.message
            : String(error);

      throw new Error(
        `Network error requesting ${new URL(url).pathname}: ${cause}`,
      );
    }
  }

  async function loadRobots() {
    if (robotsRules) {
      return robotsRules;
    }

    const response = await request(
      `${ACTIVISION_PATCH_NOTES_ORIGIN}/robots.txt`,
      "text/plain",
    );

    if (response.status === 404) {
      // No robots.txt means no restrictions.
      robotsRules = [];
    } else if (response.ok) {
      robotsRules = parseRobotsTxt(await response.text(), userAgent);
    } else {
      // Do not fetch pages when the rules cannot be read.
      throw new Error(`Unable to read robots.txt (status ${response.status}).`);
    }

    return robotsRules;
  }

  async function getHtml(rawUrl: string) {
    const url = new URL(rawUrl);

    if (
      url.origin !== ACTIVISION_PATCH_NOTES_ORIGIN ||
      !url.pathname.startsWith("/patchnotes")
    ) {
      throw new Error(
        `Refusing to fetch a URL outside the patch notes: ${rawUrl}`,
      );
    }

    const rules = await loadRobots();

    if (!isPathAllowed(rules, url.pathname + url.search)) {
      throw new RobotsDisallowedError(url.pathname);
    }

    const response = await request(url.toString(), "text/html");

    if (!response.ok) {
      throw new Error(
        `Fetching ${url.pathname} failed with status ${response.status}.`,
      );
    }

    return response.text();
  }

  return {
    sourceSlug: ACTIVISION_SOURCE_SLUG,

    async listPatches(): Promise<PatchListItem[]> {
      const html = await getHtml(ACTIVISION_PATCH_NOTES_INDEX);

      return parsePatchIndex(html, ACTIVISION_PATCH_NOTES_ORIGIN);
    },

    async fetchPatch(url: string): Promise<ParsedPatch> {
      return parsePatch(await getHtml(url), url);
    },
  };
}

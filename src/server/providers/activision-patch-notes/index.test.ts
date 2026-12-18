import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { RobotsDisallowedError, createActivisionPatchNotesProvider } from ".";

const read = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

function makeFetch(robots: string, status = 200) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    void init;
    const url = String(input);

    if (url.endsWith("/robots.txt")) {
      return new Response(robots, { status });
    }

    return new Response(
      url.endsWith("/patchnotes")
        ? read("patch-index.html")
        : read("patch-page.html"),
      { status: 200, headers: { "content-type": "text/html" } },
    );
  });
}

describe("createActivisionPatchNotesProvider", () => {
  it("lists and fetches patches with an identifiable User-Agent", async () => {
    const fetchMock = makeFetch("User-agent: *\nDisallow: /private\n");
    const provider = createActivisionPatchNotesProvider({ fetch: fetchMock });

    const list = await provider.listPatches();
    const patch = await provider.fetchPatch(list[0].url);

    expect(provider.sourceSlug).toBe("activision-warzone");
    expect(list).toHaveLength(2);
    expect(patch.adjustments.length).toBeGreaterThan(0);

    const headers = fetchMock.mock.calls[0][1]?.headers as Record<
      string,
      string
    >;

    expect(headers["User-Agent"]).toContain("WarzoneMetaHubBot");
    // robots.txt is read once per provider instance.
    expect(
      fetchMock.mock.calls.filter(([url]) =>
        String(url).endsWith("/robots.txt"),
      ),
    ).toHaveLength(1);
  });

  it("does not fetch pages that robots.txt disallows", async () => {
    const fetchMock = makeFetch("User-agent: *\nDisallow: /patchnotes\n");
    const provider = createActivisionPatchNotesProvider({ fetch: fetchMock });

    await expect(provider.listPatches()).rejects.toBeInstanceOf(
      RobotsDisallowedError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fetch anything when robots.txt cannot be read", async () => {
    const fetchMock = makeFetch("", 503);
    const provider = createActivisionPatchNotesProvider({ fetch: fetchMock });

    await expect(provider.listPatches()).rejects.toThrow(/robots\.txt/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses URLs outside the patch notes", async () => {
    const fetchMock = makeFetch("");
    const provider = createActivisionPatchNotesProvider({ fetch: fetchMock });

    await expect(
      provider.fetchPatch("https://evil.example/patchnotes/x"),
    ).rejects.toThrow(/outside the patch notes/);
    await expect(
      provider.fetchPatch("https://www.callofduty.com/blog/x"),
    ).rejects.toThrow(/outside the patch notes/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains network failures with the path that failed", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("fetch failed", {
        cause: new Error("getaddrinfo ENOTFOUND"),
      });
    });
    const provider = createActivisionPatchNotesProvider({ fetch: failing });

    await expect(provider.listPatches()).rejects.toThrow(
      "Network error requesting /robots.txt: getaddrinfo ENOTFOUND",
    );
  });
});

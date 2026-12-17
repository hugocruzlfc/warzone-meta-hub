import { describe, expect, it } from "vitest";
import { isPathAllowed, parseRobotsTxt } from "./robots";

const UA = "WarzoneMetaHubBot/0.1 (+https://example.com)";

describe("robots.txt", () => {
  it("applies the wildcard group when no specific group matches", () => {
    const rules = parseRobotsTxt(
      "User-agent: *\nDisallow: /private\nAllow: /private/open\n",
      UA,
    );

    expect(isPathAllowed(rules, "/patchnotes")).toBe(true);
    expect(isPathAllowed(rules, "/private/x")).toBe(false);
    expect(isPathAllowed(rules, "/private/open/page")).toBe(true);
  });

  it("prefers a group that names this bot", () => {
    const rules = parseRobotsTxt(
      "User-agent: *\nDisallow: /\n\nUser-agent: WarzoneMetaHubBot\nDisallow: /secret\n",
      UA,
    );

    expect(isPathAllowed(rules, "/patchnotes")).toBe(true);
    expect(isPathAllowed(rules, "/secret")).toBe(false);
  });

  it("supports wildcards, end anchors and empty Disallow", () => {
    const rules = parseRobotsTxt(
      "User-agent: *\nDisallow: /*.pdf$\nDisallow:\n",
      UA,
    );

    expect(isPathAllowed(rules, "/a/b.pdf")).toBe(false);
    expect(isPathAllowed(rules, "/a/b.pdf?x=1")).toBe(true);
  });

  it("blocks everything when the whole site is disallowed", () => {
    expect(
      isPathAllowed(
        parseRobotsTxt("User-agent: *\nDisallow: /\n", UA),
        "/patchnotes",
      ),
    ).toBe(false);
  });
});

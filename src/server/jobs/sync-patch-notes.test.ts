import { RobotsDisallowedError } from "@/server/providers/activision-patch-notes";
import { parsePatch } from "@/server/providers/activision-patch-notes/parse-patch";
import type {
  ParsedPatch,
  PatchListItem,
  PatchNotesProvider,
} from "@/server/providers/patch-notes";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakePatchRepository } from "./patch-notes/fake-repository";
import { syncPatchNotes } from "./sync-patch-notes";
import type {
  StartSyncRun,
  SyncRunRepository,
  SyncRunResult,
} from "./sync-runs";

const html = readFileSync(
  new URL(
    "../providers/activision-patch-notes/__fixtures__/patch-page.html",
    import.meta.url,
  ),
  "utf8",
);
const urlFor = (slug: string) =>
  `https://www.callofduty.com/patchnotes/2026/12/${slug}`;

function parsedFor(slug: string, overrides: Partial<ParsedPatch> = {}) {
  return { ...parsePatch(html, urlFor(slug)), ...overrides };
}

function fakeProvider(
  slugs: string[],
  fetchPatch: (url: string) => Promise<ParsedPatch> = async (url) =>
    parsedFor(url.split("/").pop() as string),
) {
  const list: PatchListItem[] = slugs.map((slug) => ({
    url: urlFor(slug),
    title: slug,
    publishedAt: null,
  }));
  const provider: PatchNotesProvider = {
    sourceSlug: "activision-warzone",
    listPatches: vi.fn(async () => list),
    fetchPatch: vi.fn(fetchPatch),
  };

  return provider;
}

function fakeSyncRuns(
  start: StartSyncRun = { status: "started", runId: "run-1" },
) {
  const finished: { runId: string; result: SyncRunResult }[] = [];
  const syncRuns: SyncRunRepository = {
    start: vi.fn(async () => start),
    finish: vi.fn(async (runId, result) => {
      finished.push({ runId, result });
    }),
  };

  return { syncRuns, finished };
}

const known = ["axion", "cronen-osprey", "vel-46"];
const sleep = vi.fn(async () => {});

describe("syncPatchNotes", () => {
  beforeEach(() => sleep.mockClear());

  it("ingests the newest patches and records a succeeded run", async () => {
    const provider = fakeProvider(["season-1-reloaded", "season-1"]);
    const { syncRuns, finished } = fakeSyncRuns();
    const fake = fakePatchRepository(known);

    const result = await syncPatchNotes({
      provider,
      patchRepository: fake.repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({
      outcome: "finished",
      status: "succeeded",
      recordsRead: 2,
      patchesCreated: 2,
      patchesUpdated: 0,
      changesWritten: 6,
      errors: [],
    });
    expect(finished).toHaveLength(1);
    expect(finished[0].result).toMatchObject({
      status: "succeeded",
      recordsRead: 2,
      recordsCreated: 2,
      recordsUpdated: 0,
      errorMessage: null,
    });
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("reports updates, not creations, on a second run", async () => {
    const fake = fakePatchRepository(known);
    const provider = fakeProvider(["season-1-reloaded"]);

    await syncPatchNotes({
      provider,
      patchRepository: fake.repository,
      syncRuns: fakeSyncRuns().syncRuns,
      sleep,
    });
    const second = await syncPatchNotes({
      provider,
      patchRepository: fake.repository,
      syncRuns: fakeSyncRuns().syncRuns,
      sleep,
    });

    expect(second).toMatchObject({
      status: "succeeded",
      patchesCreated: 0,
      patchesUpdated: 1,
    });
    expect(fake.patches.size).toBe(1);
  });

  it("only refreshes the newest maxPatches", async () => {
    const provider = fakeProvider(["a", "b", "c", "d", "e"]);

    await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns: fakeSyncRuns().syncRuns,
      maxPatches: 2,
      sleep,
    });

    expect(provider.fetchPatch).toHaveBeenCalledTimes(2);
    expect(provider.fetchPatch).toHaveBeenNthCalledWith(1, urlFor("a"));
  });

  it("is partially_succeeded when one patch fails and another is saved", async () => {
    const provider = fakeProvider(["good", "bad"], async (url) => {
      if (url.endsWith("/bad")) {
        throw new Error("Fetching /patchnotes failed with status 500.");
      }

      return parsedFor("good");
    });
    const { syncRuns, finished } = fakeSyncRuns();

    const result = await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({
      status: "partially_succeeded",
      patchesCreated: 1,
    });
    expect(finished[0].result.errorMessage).toContain("status 500");
    expect(finished[0].result.status).toBe("partially_succeeded");
  });

  it("stops on a robots.txt refusal and fails the run", async () => {
    const provider = fakeProvider(["a", "b"], async () => {
      throw new RobotsDisallowedError("/patchnotes/x");
    });
    const { syncRuns, finished } = fakeSyncRuns();

    const result = await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({ status: "failed", patchesCreated: 0 });
    expect(provider.fetchPatch).toHaveBeenCalledTimes(1);
    expect(finished[0].result.errorMessage).toMatch(/robots\.txt/);
  });

  it("fails when the index has no patches (layout probably changed)", async () => {
    const { syncRuns, finished } = fakeSyncRuns();

    const result = await syncPatchNotes({
      provider: fakeProvider([]),
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({ status: "failed" });
    expect(finished[0].result.errorMessage).toMatch(/no Warzone patches/);
  });

  it("fails and records the error when listing throws", async () => {
    const provider = fakeProvider(["a"]);

    vi.mocked(provider.listPatches).mockRejectedValueOnce(
      new Error("network down"),
    );

    const { syncRuns, finished } = fakeSyncRuns();
    const result = await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({
      status: "failed",
      errors: ["network down"],
    });
    expect(finished).toHaveLength(1);
  });

  it("counts a patch without a date as a problem, not a success", async () => {
    const provider = fakeProvider(["undated"], async () =>
      parsedFor("undated", { publishedAt: null }),
    );
    const { syncRuns, finished } = fakeSyncRuns();

    const result = await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({ status: "failed", patchesCreated: 0 });
    expect(finished[0].result.errorMessage).toMatch(/no publication date/);
  });

  it("does nothing when another run is already active", async () => {
    const provider = fakeProvider(["a"]);
    const { syncRuns } = fakeSyncRuns({
      status: "already_running",
      runId: "run-0",
      startedAt: new Date("2026-12-17T06:00:00Z"),
    });

    const result = await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(result).toMatchObject({
      outcome: "already_running",
      runId: "run-0",
    });
    expect(provider.listPatches).not.toHaveBeenCalled();
    expect(syncRuns.finish).not.toHaveBeenCalled();
  });

  it("truncates very long error messages", async () => {
    const provider = fakeProvider(["a"], async () => {
      throw new Error("x".repeat(5000));
    });
    const { syncRuns, finished } = fakeSyncRuns();

    await syncPatchNotes({
      provider,
      patchRepository: fakePatchRepository(known).repository,
      syncRuns,
      sleep,
    });

    expect(finished[0].result.errorMessage?.length).toBeLessThanOrEqual(2000);
  });
});

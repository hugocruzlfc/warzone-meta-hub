import { RobotsDisallowedError } from "@/server/providers/activision-patch-notes";
import type { PatchNotesProvider } from "@/server/providers/patch-notes";
import { ingestPatch } from "./patch-notes/ingest-patch";
import type { PatchIngestionRepository } from "./patch-notes/types";
import type { SyncRunRepository } from "./sync-runs";

export const SYNC_DEFAULTS = {
  /** Newest patches to refresh per run. Re-ingesting is idempotent. */
  maxPatches: 3,
  /** A run still `running` after this long is considered crashed. */
  staleRunMs: 15 * 60 * 1000,
  /** Pause between page fetches to stay polite with the source. */
  delayMs: 1000,
} as const;

const MAX_ERROR_MESSAGE_LENGTH = 2000;
const MAX_WARNINGS = 50;

export type SyncPatchSummary = {
  slug: string;
  status: "saved" | "skipped" | "failed";
  patchCreated?: boolean;
  changesWritten?: number;
  byType?: Record<string, number>;
  unknownWeapons?: string[];
  detail?: string;
};

export type SyncPatchNotesResult =
  | { outcome: "already_running"; runId: string; startedAt: Date }
  | {
      outcome: "finished";
      runId: string;
      status: "succeeded" | "failed" | "partially_succeeded";
      recordsRead: number;
      patchesCreated: number;
      patchesUpdated: number;
      changesWritten: number;
      patches: SyncPatchSummary[];
      errors: string[];
    };

type Deps = {
  provider: PatchNotesProvider;
  patchRepository: PatchIngestionRepository;
  syncRuns: SyncRunRepository;
  maxPatches?: number;
  staleRunMs?: number;
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
};

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export async function syncPatchNotes({
  provider,
  patchRepository,
  syncRuns,
  maxPatches = SYNC_DEFAULTS.maxPatches,
  staleRunMs = SYNC_DEFAULTS.staleRunMs,
  delayMs = SYNC_DEFAULTS.delayMs,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: Deps): Promise<SyncPatchNotesResult> {
  const started = await syncRuns.start(provider.sourceSlug, {
    staleAfterMs: staleRunMs,
  });

  if (started.status === "already_running") {
    return {
      outcome: "already_running",
      runId: started.runId,
      startedAt: started.startedAt,
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const patches: SyncPatchSummary[] = [];
  let recordsRead = 0;
  let patchesCreated = 0;
  let patchesUpdated = 0;
  let changesWritten = 0;

  try {
    const list = await provider.listPatches();

    if (list.length === 0) {
      throw new Error(
        "The patch notes index returned no Warzone patches (the page layout may have changed).",
      );
    }

    for (const [index, item] of list.slice(0, maxPatches).entries()) {
      if (index > 0) {
        await sleep(delayMs);
      }

      try {
        const parsed = await provider.fetchPatch(item.url);

        recordsRead += 1;

        const result = await ingestPatch(parsed, {
          repository: patchRepository,
        });

        warnings.push(
          ...result.warnings.map((w) => `${result.patchSlug}: ${w}`),
        );

        if (result.status === "skipped") {
          errors.push(`${result.patchSlug}: skipped. ${result.reason}`);
          patches.push({
            slug: result.patchSlug,
            status: "skipped",
            detail: result.reason,
          });
          continue;
        }

        if (result.patchCreated) {
          patchesCreated += 1;
        } else {
          patchesUpdated += 1;
        }

        changesWritten += result.changesWritten;
        patches.push({
          slug: result.patchSlug,
          status: "saved",
          patchCreated: result.patchCreated,
          changesWritten: result.changesWritten,
          byType: result.byType,
          unknownWeapons: result.unknownWeapons,
        });
      } catch (error) {
        // Disallowed by robots.txt: stop everything instead of trying other pages.
        if (error instanceof RobotsDisallowedError) {
          throw error;
        }

        errors.push(`${item.url}: ${messageOf(error)}`);
        patches.push({
          slug: item.url,
          status: "failed",
          detail: messageOf(error),
        });
      }
    }
  } catch (error) {
    errors.push(messageOf(error));
  }

  const saved = patchesCreated + patchesUpdated;
  const status =
    errors.length === 0
      ? "succeeded"
      : saved > 0
        ? "partially_succeeded"
        : "failed";

  await syncRuns.finish(started.runId, {
    status,
    recordsRead,
    recordsCreated: patchesCreated,
    recordsUpdated: patchesUpdated,
    errorMessage:
      errors.length > 0
        ? errors.join("\n").slice(0, MAX_ERROR_MESSAGE_LENGTH)
        : null,
    metadata: {
      changesWritten,
      patches,
      warnings: warnings.slice(0, MAX_WARNINGS),
    },
  });

  return {
    outcome: "finished",
    runId: started.runId,
    status,
    recordsRead,
    patchesCreated,
    patchesUpdated,
    changesWritten,
    patches,
    errors,
  };
}

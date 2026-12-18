import type { Database } from "@/server/db";
import { dataSources, syncRuns } from "@/server/db/schema";
import type { SyncRunRepository } from "@/server/jobs/sync-runs";
import { and, eq, lt } from "drizzle-orm";

export function createSyncRunRepository(db: Database): SyncRunRepository {
  return {
    async start(sourceSlug, { staleAfterMs }) {
      const [source] = await db
        .select({ id: dataSources.id, isActive: dataSources.isActive })
        .from(dataSources)
        .where(eq(dataSources.slug, sourceSlug))
        .limit(1);

      if (!source || !source.isActive) {
        throw new Error(
          `Data source "${sourceSlug}" is missing or inactive. Run pnpm db:seed.`,
        );
      }

      // Close runs that never finished so they cannot block future syncs.
      await db
        .update(syncRuns)
        .set({
          status: "failed",
          finishedAt: new Date(),
          errorMessage: "Run did not finish (timed out or crashed).",
        })
        .where(
          and(
            eq(syncRuns.sourceId, source.id),
            eq(syncRuns.status, "running"),
            lt(syncRuns.startedAt, new Date(Date.now() - staleAfterMs)),
          ),
        );

      const [active] = await db
        .select({ id: syncRuns.id, startedAt: syncRuns.startedAt })
        .from(syncRuns)
        .where(
          and(eq(syncRuns.sourceId, source.id), eq(syncRuns.status, "running")),
        )
        .limit(1);

      if (active) {
        return {
          status: "already_running",
          runId: active.id,
          startedAt: active.startedAt,
        };
      }

      const [run] = await db
        .insert(syncRuns)
        .values({ sourceId: source.id })
        .returning({ id: syncRuns.id });

      return { status: "started", runId: run.id };
    },

    async finish(runId, result) {
      await db
        .update(syncRuns)
        .set({
          status: result.status,
          finishedAt: new Date(),
          recordsRead: result.recordsRead,
          recordsCreated: result.recordsCreated,
          recordsUpdated: result.recordsUpdated,
          errorMessage: result.errorMessage,
          metadata: result.metadata,
        })
        .where(eq(syncRuns.id, runId));
    },
  };
}

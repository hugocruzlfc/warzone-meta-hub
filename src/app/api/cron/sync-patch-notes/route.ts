import { env } from "@/lib/env/server";
import { db } from "@/server/db";
import { isAuthorizedCronRequest } from "@/server/jobs/authorize-cron";
import { syncPatchNotes } from "@/server/jobs/sync-patch-notes";
import { createActivisionPatchNotesProvider } from "@/server/providers/activision-patch-notes";
import { createPatchIngestionRepository } from "@/server/repositories/patch-repository";
import { createSyncRunRepository } from "@/server/repositories/sync-run-repository";
import { NextResponse, type NextRequest } from "next/server";

// Daily sync (see vercel.json). All logic lives in `syncPatchNotes`; this
// handler only authenticates, wires dependencies and shapes the response, so
// the trigger can move to another scheduler without touching the job.
export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const secret = env.CRON_SECRET;

  // Fail closed: without a configured secret nobody can trigger the sync.
  if (!secret) {
    return NextResponse.json(
      {
        error: {
          code: "CRON_NOT_CONFIGURED",
          message: "CRON_SECRET is not configured.",
        },
      },
      { status: 503, headers: noStore },
    );
  }

  if (!isAuthorizedCronRequest(request.headers.get("authorization"), secret)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Unauthorized." } },
      { status: 401, headers: noStore },
    );
  }

  try {
    const result = await syncPatchNotes({
      provider: createActivisionPatchNotesProvider(),
      patchRepository: createPatchIngestionRepository(db),
      syncRuns: createSyncRunRepository(db),
    });

    if (result.outcome === "already_running") {
      return NextResponse.json(result, { headers: noStore });
    }

    // A failed run answers 500 so it shows as failed in the Vercel cron logs.
    return NextResponse.json(result, {
      status: result.status === "failed" ? 500 : 200,
      headers: noStore,
    });
  } catch (error) {
    console.error("[GET /api/cron/sync-patch-notes] Sync failed.", error);

    return NextResponse.json(
      {
        error: {
          code: "SYNC_FAILED",
          message: "The patch notes sync could not run.",
        },
      },
      { status: 500, headers: noStore },
    );
  }
}

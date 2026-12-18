export type SyncRunResult = {
  status: "succeeded" | "failed" | "partially_succeeded";
  recordsRead: number;
  recordsCreated: number;
  recordsUpdated: number;
  errorMessage: string | null;
  metadata: Record<string, unknown>;
};

export type StartSyncRun =
  | { status: "started"; runId: string }
  | { status: "already_running"; runId: string; startedAt: Date };

export interface SyncRunRepository {
  /**
   * Opens a `running` row for the source. Returns `already_running` when
   * another run is still active. Runs left `running` for longer than
   * `staleAfterMs` (crashed or timed out) are closed as failed first.
   */
  start(
    sourceSlug: string,
    options: { staleAfterMs: number },
  ): Promise<StartSyncRun>;
  finish(runId: string, result: SyncRunResult): Promise<void>;
}

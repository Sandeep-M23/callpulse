export interface RunRef {
  accountId: string;
  runId: string;
}

/**
 * "This run's projections changed." Published after a projection commits;
 * the SSE hub (step 4) listens. Today in-process; with several instances,
 * Postgres LISTEN/NOTIFY, and at scale Redis pub/sub.
 */
export interface LiveBus {
  publishRunChanged(run: RunRef): void;
  /** Returns an unsubscribe function. */
  onRunChanged(listener: (run: RunRef) => void): () => void;
}

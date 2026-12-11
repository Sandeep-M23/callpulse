// Identifies one run of one tenant
export interface RunRef {
  accountId: string;
  runId: string;
}

// "This run's projections changed", published after a projection commits; in-process today
export interface LiveBus {
  publishRunChanged(run: RunRef): void;
  onRunChanged(listener: (run: RunRef) => void): () => void;
}

export interface ProjectorKick {
  accountId: string;
  runId: string;
}

/**
 * Wakes the projector after an event is stored. Losing a kick is harmless:
 * the event row is the job, and the projector also drains on start and on a
 * safety poll. Today in-process; with several instances, LISTEN/NOTIFY.
 */
export interface ProjectorSignal {
  kick(target: ProjectorKick): void;
  /** Returns an unsubscribe function. */
  onKick(listener: (target: ProjectorKick) => void): () => void;
}

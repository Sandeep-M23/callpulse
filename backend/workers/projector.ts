import { logger } from '../shared/config/logger';
import { ProjectorSignal } from '../shared/interfaces/projector-signal';
import { claimAndApplyNext } from '../shared/services/projection/projection-service';

export interface ProjectorOptions {
  signal: ProjectorSignal;
  /** Safety poll interval while there has been recent traffic. */
  pollMs: number;
  /** Stop polling after this long without a kick, so the database can idle. */
  idleAfterMs: number;
}

export interface Projector {
  start(): void;
  stop(): Promise<void>;
  /** Resolves once the current drain (if any) has finished. */
  whenIdle(): Promise<void>;
}

/**
 * Consumes the Postgres queue (events with processed_at IS NULL), one event
 * per transaction, oldest first. Woken by an in-process kick after each
 * accepted event, once at start (recovers anything a crash left pending),
 * on a safety poll while traffic is recent, and when a backoff expires.
 */
export const createProjector = ({
  signal,
  pollMs,
  idleAfterMs,
}: ProjectorOptions): Projector => {
  let running = false;
  let draining: Promise<void> | null = null;
  let wakeAgain = false;
  let lastActivityAt = 0;
  let poll: NodeJS.Timeout | undefined;
  let unsubscribe: (() => void) | undefined;

  const drain = async () => {
    let applied = 0;
    while (running) {
      let result;
      try {
        result = await claimAndApplyNext();
      } catch (error) {
        // Database unavailable: stop now; the next kick or poll retries.
        logger.error('Projector paused: database unavailable', {
          error: error instanceof Error ? error.message : error,
        });
        return;
      }
      if (!result) break;
      if (result.status === 'applied') applied++;
      if (result.status === 'failed' && result.retryInMs !== null) {
        setTimeout(wake, result.retryInMs).unref();
      }
    }
    if (applied) logger.debug('Projector drained', { applied });
  };

  function wake() {
    if (!running) return;
    if (draining) {
      wakeAgain = true;
      return;
    }
    draining = drain().finally(() => {
      draining = null;
      if (wakeAgain) {
        wakeAgain = false;
        wake();
      }
    });
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastActivityAt = Date.now();
      unsubscribe = signal.onKick(() => {
        lastActivityAt = Date.now();
        wake();
      });
      poll = setInterval(() => {
        if (Date.now() - lastActivityAt < idleAfterMs) wake();
      }, pollMs).unref();
      logger.info('Projector started', { pollMs, idleAfterMs });
      wake();
    },
    async stop() {
      running = false;
      clearInterval(poll);
      unsubscribe?.();
      await draining;
      logger.info('Projector stopped');
    },
    whenIdle: async () => {
      while (draining) await draining;
    },
  };
};

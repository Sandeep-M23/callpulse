import { logger } from '../shared/config/logger';
import { Projector, ProjectorOptions } from '../shared/interfaces/projector';
import { claimAndApplyNext } from '../shared/services/projection/projectionService';
import { errorMessage } from '../shared/utils/helpers/errors';

// Drains the Postgres queue one event per transaction, woken by kicks, at start, by a safety poll and when a backoff expires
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

  // Applies events until none are due; stops early if the database is down and lets the next wake retry
  const drain = async () => {
    let applied = 0;
    while (running) {
      let result;
      try {
        result = await claimAndApplyNext();
      } catch (error) {
        logger.error('Projector paused: database unavailable', {
          error: errorMessage(error),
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

  // Starts a drain, or queues one more if a drain is already running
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
    // Subscribe to kicks, poll only while traffic is recent, and drain anything a crash left pending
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

    // Stop waking and wait for the current drain to finish
    async stop() {
      running = false;
      clearInterval(poll);
      unsubscribe?.();
      await draining;
      logger.info('Projector stopped');
    },

    // Resolves once no drain is running (used by tests)
    whenIdle: async () => {
      while (draining) await draining;
    },
  };
};

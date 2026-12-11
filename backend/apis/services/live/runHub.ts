import { Response } from 'express';
import { logger } from '../../../shared/config/logger';
import { errorMessage } from '../../../shared/utils/helpers/errors';
import {
  RunHub,
  RunHubOptions,
  RunSubscribers,
} from '../../interfaces/services/runHub';
import {
  SNAPSHOT_COALESCE_MS,
  SSE_HEADERS,
  SSE_HEARTBEAT_MS,
  SSE_RETRY_MS,
} from '../../utils/constants/live';
import {
  runKey,
  writeHeartbeat,
  writeRetry,
  writeSnapshot,
} from '../../utils/helpers/sse';

// Fans run changes out to SSE clients as full snapshots, so a reconnecting client is right after one message and nothing is replayed
export const createRunHub = ({
  bus,
  buildSnapshot,
  coalesceMs = SNAPSHOT_COALESCE_MS,
  heartbeatMs = SSE_HEARTBEAT_MS,
  retryMs = SSE_RETRY_MS,
}: RunHubOptions): RunHub => {
  const subscribers = new Map<string, RunSubscribers>();
  const scheduled = new Map<string, NodeJS.Timeout>();

  // Builds one snapshot and sends it to every client of the run; on failure clients keep their last state
  const broadcast = async (key: string) => {
    scheduled.delete(key);
    const entry = subscribers.get(key);
    if (!entry?.clients.size) return;
    try {
      const snapshot = await buildSnapshot(entry.run, { catchUp: false });
      for (const res of entry.clients) writeSnapshot(res, snapshot);
    } catch (error) {
      logger.error('Failed to build live snapshot', {
        ...entry.run,
        error: errorMessage(error),
      });
    }
  };

  // Coalesce bursts of changes into one broadcast per window, only for runs someone is watching
  const unsubscribeBus = bus.onRunChanged(run => {
    const key = runKey(run);
    if (!subscribers.has(key) || scheduled.has(key)) return;
    scheduled.set(
      key,
      setTimeout(() => void broadcast(key), coalesceMs)
    );
  });

  // Keep idle streams open through proxies
  const heartbeat = setInterval(() => {
    for (const { clients } of subscribers.values()) {
      for (const res of clients) writeHeartbeat(res);
    }
  }, heartbeatMs).unref();

  // Drops a closed client, and the run's entry and pending timer once nobody is left
  const remove = (key: string, res: Response) => {
    const entry = subscribers.get(key);
    if (!entry) return;
    entry.clients.delete(res);
    if (!entry.clients.size) {
      subscribers.delete(key);
      clearTimeout(scheduled.get(key));
      scheduled.delete(key);
    }
  };

  return {
    async subscribe(run, res) {
      // Open the stream
      const key = runKey(run);
      res.status(200).set(SSE_HEADERS);
      res.flushHeaders();
      writeRetry(res, retryMs);

      // Register the client and clean up when it disconnects
      const entry = subscribers.get(key) ?? {
        run,
        clients: new Set<Response>(),
      };
      entry.clients.add(res);
      subscribers.set(key, entry);
      res.on('close', () => remove(key, res));

      // Send current state first, so a (re)connecting client is right immediately
      try {
        writeSnapshot(res, await buildSnapshot(run, { catchUp: true }));
      } catch (error) {
        logger.error('Failed to build initial live snapshot', {
          ...run,
          error: errorMessage(error),
        });
      }
    },

    // Open streams across all runs
    subscriberCount: () =>
      [...subscribers.values()].reduce(
        (sum, entry) => sum + entry.clients.size,
        0
      ),

    // Stop listening, cancel timers and end every stream
    close() {
      unsubscribeBus();
      clearInterval(heartbeat);
      for (const timer of scheduled.values()) clearTimeout(timer);
      for (const { clients } of subscribers.values()) {
        for (const res of clients) res.end();
      }
      subscribers.clear();
    },
  };
};

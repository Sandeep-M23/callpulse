import { Response } from 'express';
import { logger } from '../../../shared/config/logger';
import { LiveBus, RunRef } from '../../../shared/interfaces/live-bus';
import { RunSnapshot } from '../../../shared/interfaces/snapshot';

export interface RunHubOptions {
  bus: LiveBus;
  buildSnapshot: (
    run: RunRef,
    options: { catchUp: boolean }
  ) => Promise<RunSnapshot>;
  /** At most one push per run per window, however many events land. */
  coalesceMs?: number;
  heartbeatMs?: number;
  /** Client reconnect delay sent as the SSE `retry:` field. */
  retryMs?: number;
}

export interface RunHub {
  subscribe(run: RunRef, res: Response): Promise<void>;
  subscriberCount(): number;
  close(): void;
}

const keyOf = ({ accountId, runId }: RunRef) => `${accountId}\u0000${runId}`;

const writeSnapshot = (res: Response, snapshot: RunSnapshot) =>
  res.write(
    `id: ${snapshot.version}\nevent: snapshot\ndata: ${JSON.stringify(snapshot)}\n\n`
  );

/**
 * Fans "run changed" signals out to SSE clients as full snapshots. Every
 * message is complete state, so a reconnecting client is correct again after
 * its first message; nothing is replayed.
 */
export const createRunHub = ({
  bus,
  buildSnapshot,
  coalesceMs = 250,
  heartbeatMs = 15_000,
  retryMs = 2_000,
}: RunHubOptions): RunHub => {
  const subscribers = new Map<
    string,
    { run: RunRef; clients: Set<Response> }
  >();
  const scheduled = new Map<string, NodeJS.Timeout>();

  const broadcast = async (key: string) => {
    scheduled.delete(key);
    const entry = subscribers.get(key);
    if (!entry?.clients.size) return;
    try {
      const snapshot = await buildSnapshot(entry.run, { catchUp: false });
      for (const res of entry.clients) writeSnapshot(res, snapshot);
    } catch (error) {
      // Clients keep their last state; the next change or reconnect retries.
      logger.error('Failed to build live snapshot', {
        ...entry.run,
        error: error instanceof Error ? error.message : error,
      });
    }
  };

  const unsubscribeBus = bus.onRunChanged(run => {
    const key = keyOf(run);
    if (!subscribers.has(key) || scheduled.has(key)) return;
    scheduled.set(
      key,
      setTimeout(() => void broadcast(key), coalesceMs)
    );
  });

  const heartbeat = setInterval(() => {
    for (const { clients } of subscribers.values()) {
      for (const res of clients) res.write(': ping\n\n');
    }
  }, heartbeatMs).unref();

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
      const key = keyOf(run);
      res.status(200).set({
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        // Stop proxies (nginx, Render) from buffering the stream.
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();
      res.write(`retry: ${retryMs}\n\n`);

      const entry = subscribers.get(key) ?? {
        run,
        clients: new Set<Response>(),
      };
      entry.clients.add(res);
      subscribers.set(key, entry);
      res.on('close', () => remove(key, res));

      // Current state first, so a (re)connecting client is immediately right.
      try {
        writeSnapshot(res, await buildSnapshot(run, { catchUp: true }));
      } catch (error) {
        logger.error('Failed to build initial live snapshot', {
          ...run,
          error: error instanceof Error ? error.message : error,
        });
      }
    },
    subscriberCount: () =>
      [...subscribers.values()].reduce(
        (sum, entry) => sum + entry.clients.size,
        0
      ),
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

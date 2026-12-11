import { Response } from 'express';
import { logger } from '../../../shared/config/logger';
import { errorMessage } from '../../../shared/utils/helpers/errors';
import {
  RunListHub,
  RunListHubOptions,
} from '../../interfaces/services/runListHub';
import {
  RUN_LIST_COALESCE_MS,
  SSE_HEADERS,
  SSE_HEARTBEAT_MS,
  SSE_RETRY_MS,
} from '../../utils/constants/live';
import {
  writeHeartbeat,
  writeRetry,
  writeRunList,
} from '../../utils/helpers/sse';

// Pushes the run list to an account's dashboards whenever one of its runs changes, so new runs appear without polling
export const createRunListHub = ({
  bus,
  listRuns,
  coalesceMs = RUN_LIST_COALESCE_MS,
  heartbeatMs = SSE_HEARTBEAT_MS,
  retryMs = SSE_RETRY_MS,
}: RunListHubOptions): RunListHub => {
  const subscribers = new Map<string, Set<Response>>();
  const scheduled = new Map<string, NodeJS.Timeout>();

  // Loads the list once and sends it to every client of the account; on failure clients keep their last list
  const broadcast = async (accountId: string) => {
    scheduled.delete(accountId);
    const clients = subscribers.get(accountId);
    if (!clients?.size) return;
    try {
      const runs = await listRuns(accountId);
      for (const res of clients) writeRunList(res, runs);
    } catch (error) {
      logger.error('Failed to build live run list', {
        accountId,
        error: errorMessage(error),
      });
    }
  };

  // Coalesce bursts of run changes into one list per window, only for accounts someone is watching
  const unsubscribeBus = bus.onRunChanged(({ accountId }) => {
    if (!subscribers.has(accountId) || scheduled.has(accountId)) return;
    scheduled.set(
      accountId,
      setTimeout(() => void broadcast(accountId), coalesceMs)
    );
  });

  // Keep idle streams open through proxies
  const heartbeat = setInterval(() => {
    for (const clients of subscribers.values()) {
      for (const res of clients) writeHeartbeat(res);
    }
  }, heartbeatMs).unref();

  // Drops a closed client, and the account's entry and pending timer once nobody is left
  const remove = (accountId: string, res: Response) => {
    const clients = subscribers.get(accountId);
    if (!clients) return;
    clients.delete(res);
    if (!clients.size) {
      subscribers.delete(accountId);
      clearTimeout(scheduled.get(accountId));
      scheduled.delete(accountId);
    }
  };

  return {
    async subscribe(accountId, res) {
      // Open the stream
      res.status(200).set(SSE_HEADERS);
      res.flushHeaders();
      writeRetry(res, retryMs);

      // Register the client and clean up when it disconnects
      const clients = subscribers.get(accountId) ?? new Set<Response>();
      clients.add(res);
      subscribers.set(accountId, clients);
      res.on('close', () => remove(accountId, res));

      // Send the current list first, so a (re)connecting client is right immediately
      try {
        writeRunList(res, await listRuns(accountId));
      } catch (error) {
        logger.error('Failed to build initial run list', {
          accountId,
          error: errorMessage(error),
        });
      }
    },

    // Open streams across all accounts
    subscriberCount: () =>
      [...subscribers.values()].reduce((sum, clients) => sum + clients.size, 0),

    // Stop listening, cancel timers and end every stream
    close() {
      unsubscribeBus();
      clearInterval(heartbeat);
      for (const timer of scheduled.values()) clearTimeout(timer);
      for (const clients of subscribers.values()) {
        for (const res of clients) res.end();
      }
      subscribers.clear();
      scheduled.clear();
    },
  };
};

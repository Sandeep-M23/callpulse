import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RunSnapshot } from '@/@types/api';
import {
  ACCOUNT_ID,
  API,
  API_BASE_URL,
  POLL_FALLBACK_MS,
  QUERY_KEYS,
  STREAM_FAILURES_BEFORE_POLLING,
} from '@/utils/constants/api';
import { fetchSnapshot } from '@/utils/services/runs';

export type ConnectionState =
  'connecting' | 'live' | 'reconnecting' | 'polling';

interface StreamStatus {
  runId: string | null;
  state: ConnectionState;
  lastMessageAt: number | null;
}

const REOPEN_DELAY_MS = 2_000;

/**
 * Live state of one run. The first snapshot comes over REST; the SSE stream
 * then replaces it with every newer snapshot. Each message is the full state,
 * so after a reconnect the first message makes the view correct again. If the
 * stream keeps failing, the snapshot query polls until it recovers.
 */
export const useLiveRun = (runId: string | null) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StreamStatus>({
    runId: null,
    state: 'connecting',
    lastMessageAt: null,
  });
  // Status from a previous run never leaks into the new one.
  const current: StreamStatus =
    status.runId === runId
      ? status
      : { runId, state: 'connecting', lastMessageAt: null };

  const query = useQuery({
    queryKey: QUERY_KEYS.SNAPSHOT(runId ?? ''),
    queryFn: () => fetchSnapshot(runId as string),
    enabled: Boolean(runId),
    // The stream keeps it fresh; poll only while the stream is down.
    staleTime: Infinity,
    refetchInterval: current.state === 'polling' ? POLL_FALLBACK_MS : false,
  });

  useEffect(() => {
    if (!runId) return;
    const key = QUERY_KEYS.SNAPSHOT(runId);
    const url = `${API_BASE_URL}${API.RUN_STREAM(runId)}?account_id=${encodeURIComponent(ACCOUNT_ID)}`;
    let source: EventSource | null = null;
    let reopenTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let disposed = false;

    const update = (state: ConnectionState, gotMessage = false) =>
      setStatus((prev) => ({
        runId,
        state,
        lastMessageAt: gotMessage
          ? Date.now()
          : prev.runId === runId
            ? prev.lastMessageAt
            : null,
      }));

    const open = () => {
      source = new EventSource(url);
      source.onopen = () => {
        failures = 0;
        update('live');
      };
      source.addEventListener('snapshot', (event) => {
        const snapshot: RunSnapshot = JSON.parse((event as MessageEvent).data);
        // Never let an older snapshot overwrite a newer one.
        queryClient.setQueryData<RunSnapshot>(key, (prev) =>
          !prev || snapshot.version >= prev.version ? snapshot : prev
        );
        failures = 0;
        update('live', true);
      });
      source.onerror = () => {
        failures += 1;
        update(
          failures >= STREAM_FAILURES_BEFORE_POLLING
            ? 'polling'
            : 'reconnecting'
        );
        // The browser retries by itself unless the stream was closed for good
        // (e.g. an HTTP error status); then reopen it ourselves.
        if (source?.readyState === EventSource.CLOSED && !disposed) {
          reopenTimer = setTimeout(open, REOPEN_DELAY_MS);
        }
      };
    };

    open();
    return () => {
      disposed = true;
      clearTimeout(reopenTimer);
      source?.close();
    };
  }, [runId, queryClient]);

  const lastUpdateAt =
    Math.max(current.lastMessageAt ?? 0, query.dataUpdatedAt ?? 0) || null;

  return {
    snapshot: query.data,
    isLoading: Boolean(runId) && query.isPending,
    error: query.error,
    connection: current.state,
    lastUpdateAt,
  };
};

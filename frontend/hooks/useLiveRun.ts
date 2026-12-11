import { RunSnapshot } from '@/@types/api/runs.types';
import { ConnectionState, StreamStatus } from '@/@types/hooks/liveRun.types';
import {
  ACCOUNT_ID,
  API,
  API_BASE_URL,
  POLL_FALLBACK_MS,
  QUERY_KEYS,
  STREAM_FAILURES_BEFORE_POLLING,
  STREAM_REOPEN_MS,
} from '@/utils/constants/api';
import { fetchSnapshot } from '@/utils/services/runs';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';

// Live snapshot of a run: REST first, then the SSE stream, polling if the stream keeps failing; the previous run stays on screen while a new one loads.
export const useLiveRun = (runId: string | null) => {
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<StreamStatus>({
    runId: null,
    state: 'connecting',
    lastMessageAt: null,
  });

  // Switching runs while live stays live; the new stream opens in milliseconds and errors still downgrade it
  const current: StreamStatus =
    status.runId === runId
      ? status
      : {
          runId,
          state: status.state === 'live' ? 'live' : 'connecting',
          lastMessageAt: null,
        };

  const query = useQuery({
    queryKey: QUERY_KEYS.SNAPSHOT(runId ?? ''),
    queryFn: () => fetchSnapshot(runId as string),
    enabled: Boolean(runId),
    staleTime: Infinity,
    placeholderData: keepPreviousData,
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
        if (source?.readyState === EventSource.CLOSED && !disposed) {
          reopenTimer = setTimeout(open, STREAM_REOPEN_MS);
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
    isSwitching: query.isPlaceholderData,
    error: query.error,
    connection: runId ? current.state : ('idle' as const),
    lastUpdateAt,
  };
};

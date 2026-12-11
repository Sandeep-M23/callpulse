import { RunSummary } from '@/@types/api/runs.types';
import {
  ACCOUNT_ID,
  API,
  API_BASE_URL,
  QUERY_KEYS,
  RUNS_REFETCH_MS,
  STREAM_FAILURES_BEFORE_POLLING,
  STREAM_REOPEN_MS,
} from '@/utils/constants/api';
import { fetchRuns } from '@/utils/services/runs';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

// The account's run list: REST first, then pushed over SSE as runs change, polling only if the stream keeps failing.
export const useLiveRuns = () => {
  const queryClient = useQueryClient();
  const [streamDown, setStreamDown] = useState(false);

  const query = useQuery({
    queryKey: QUERY_KEYS.RUNS,
    queryFn: fetchRuns,
    refetchInterval: streamDown ? RUNS_REFETCH_MS : false,
  });

  useEffect(() => {
    const url = `${API_BASE_URL}${API.RUNS_STREAM}?account_id=${encodeURIComponent(ACCOUNT_ID)}`;

    let source: EventSource | null = null;
    let reopenTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let disposed = false;

    const open = () => {
      source = new EventSource(url);

      source.onopen = () => {
        failures = 0;
        setStreamDown(false);
      };

      source.addEventListener('runs', (event) => {
        const runs: RunSummary[] = JSON.parse((event as MessageEvent).data);
        queryClient.setQueryData<RunSummary[]>(QUERY_KEYS.RUNS, runs);
        failures = 0;
        setStreamDown(false);
      });

      source.onerror = () => {
        failures += 1;
        if (failures >= STREAM_FAILURES_BEFORE_POLLING) setStreamDown(true);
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
  }, [queryClient]);

  return query;
};

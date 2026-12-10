import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS, RUNS_REFETCH_MS } from '@/utils/constants/api';
import { fetchRuns } from '@/utils/services/runs';

/** Runs for the selector, most recently active first; polled to spot new runs. */
export const useRuns = () =>
  useQuery({
    queryKey: QUERY_KEYS.RUNS,
    queryFn: fetchRuns,
    refetchInterval: RUNS_REFETCH_MS,
  });

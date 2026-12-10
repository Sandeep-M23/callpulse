import { useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAtom } from 'jotai';
import { followLatestAtom } from '@/store/atoms/dashboard';
import { useRuns } from './useRuns';

/**
 * Which run the dashboard shows. "Follow latest" tracks the most recently
 * active run (so a simulator pack moves from check to check on its own);
 * picking a run turns it off. The choice is mirrored to ?run= for sharing.
 */
export const useSelectedRun = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const runParam = searchParams.get('run');
  const [followLatest, setFollowLatest] = useAtom(followLatestAtom);
  const runsQuery = useRuns();
  const latest = runsQuery.data?.[0]?.runId ?? null;

  const selectedRunId = followLatest
    ? (latest ?? runParam)
    : (runParam ?? latest);

  const replaceRun = useCallback(
    (runId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('run', runId);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Keep the URL in step with what is shown.
  useEffect(() => {
    if (selectedRunId && selectedRunId !== runParam) replaceRun(selectedRunId);
  }, [selectedRunId, runParam, replaceRun]);

  const selectRun = useCallback(
    (runId: string) => {
      setFollowLatest(false);
      replaceRun(runId);
    },
    [replaceRun, setFollowLatest]
  );

  return {
    runs: runsQuery.data ?? [],
    runsLoading: runsQuery.isPending,
    runsError: runsQuery.error,
    selectedRunId,
    selectRun,
    followLatest,
    setFollowLatest,
  };
};

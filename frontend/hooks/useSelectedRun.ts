import { followLatestAtom, selectedRunAtom } from '@/store/atoms/dashboard';
import { useLiveRuns } from '@/hooks/useLiveRuns';
import { useAtom } from 'jotai';
import { useCallback } from 'react';

// Which run is shown: the latest while following, otherwise the one picked by hand (remembered in localStorage).
export const useSelectedRun = () => {
  const [followLatest, setFollowLatest] = useAtom(followLatestAtom);
  const [pickedRunId, setPickedRunId] = useAtom(selectedRunAtom);

  const runsQuery = useLiveRuns();
  const runs = runsQuery.data ?? [];
  const latest = runs[0]?.runId ?? null;

  // A picked run that no longer exists (database cleared) falls back to the latest
  const pickedExists = runs.some((run) => run.runId === pickedRunId);
  const selectedRunId = !followLatest && pickedExists ? pickedRunId : latest;

  // Picking a run swaps state, not the URL, so reset the page scroll by hand
  const selectRun = useCallback(
    (runId: string) => {
      setFollowLatest(false);
      setPickedRunId(runId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setFollowLatest, setPickedRunId]
  );

  return {
    runs,
    runsLoading: runsQuery.isPending,
    runsError: runsQuery.error,
    selectedRunId,
    selectRun,
    followLatest,
    setFollowLatest,
  };
};

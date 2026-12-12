import { followLatestAtom, selectedRunAtom } from '@/store/atoms/dashboard';
import { useLiveRuns } from '@/hooks/useLiveRuns';
import { useAtom } from 'jotai';
import { useCallback, useState } from 'react';

// Which run is shown: the latest while following, otherwise the one picked by hand (remembered in localStorage).
export const useSelectedRun = () => {
  const [followLatest, setFollowLatest] = useAtom(followLatestAtom);
  const [pickedRunId, setPickedRunId] = useAtom(selectedRunAtom);
  // A run looked at by hand while following, held until the next run starts
  const [hold, setHold] = useState<{
    runId: string;
    latest: string | null;
  } | null>(null);

  const runsQuery = useLiveRuns();
  const runs = runsQuery.data ?? [];
  const latest = runs[0]?.runId ?? null;

  // A picked run that no longer exists (database cleared) falls back to the latest
  const pickedExists = runs.some((run) => run.runId === pickedRunId);
  const holdActive =
    followLatest &&
    hold !== null &&
    hold.latest === latest &&
    runs.some((run) => run.runId === hold.runId);
  const selectedRunId = holdActive
    ? hold.runId
    : !followLatest && pickedExists
      ? pickedRunId
      : latest;

  // Picking a run swaps state, not the URL, so reset the page scroll by hand
  const selectRun = useCallback(
    (runId: string) => {
      if (followLatest) setHold({ runId, latest });
      else setPickedRunId(runId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [followLatest, latest, setPickedRunId]
  );

  // Turning follow off keeps the run on screen; turning it on goes back to the latest run
  const changeFollowLatest = useCallback(
    (next: boolean) => {
      if (!next && selectedRunId) setPickedRunId(selectedRunId);
      setHold(null);
      setFollowLatest(next);
    },
    [selectedRunId, setFollowLatest, setPickedRunId]
  );

  return {
    runs,
    runsLoading: runsQuery.isPending,
    runsError: runsQuery.error,
    selectedRunId,
    selectRun,
    followLatest,
    setFollowLatest: changeFollowLatest,
  };
};

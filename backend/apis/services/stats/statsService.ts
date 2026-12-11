import { computeStats } from '../../../shared/domain/computeStats';
import { RunRef } from '../../../shared/interfaces/liveBus';
import { Stats } from '../../../shared/interfaces/projection';
import {
  loadRunAgents,
  loadRunCalls,
} from '../../../shared/services/projection/projectionRepository';
import { catchUpRun } from '../../../shared/services/projection/projectionService';

// Stats for one run after a catch-up, so every acknowledged event counts even if the projector is behind; unknown runs are all zeros
export const getRunStats = async (run: RunRef): Promise<Stats> => {
  await catchUpRun(run);
  const [calls, agents] = await Promise.all([
    loadRunCalls(run),
    loadRunAgents(run),
  ]);
  return computeStats(calls, agents);
};

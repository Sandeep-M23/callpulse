import { computeStats } from '../../../shared/domain/compute-stats';
import { RunRef } from '../../../shared/interfaces/live-bus';
import { Stats } from '../../../shared/interfaces/projection';
import {
  loadRunAgents,
  loadRunCalls,
} from '../../../shared/services/projection/projection-repository';
import { catchUpRun } from '../../../shared/services/projection/projection-service';

/**
 * Stats for one run. Catch-up first, so the answer includes every event we
 * acknowledged even if the projector is behind. Unknown runs are all zeros.
 */
export const getRunStats = async (run: RunRef): Promise<Stats> => {
  await catchUpRun(run);
  const [calls, agents] = await Promise.all([
    loadRunCalls(run),
    loadRunAgents(run),
  ]);
  return computeStats(calls, agents);
};

import { RecentCall, RecentOutcome } from '@/@types/api/runs.types';

// Number of recent calls with the given outcome.
export const countByOutcome = (calls: RecentCall[], outcome: RecentOutcome) =>
  calls.filter((c) => c.outcome === outcome).length;

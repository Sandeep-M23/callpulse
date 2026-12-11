import { Stats } from '@/@types/api/runs.types';
import { SlaState } from '@/@types/components/block/dashboard.types';
import { SLA_MIN_RESOLVED_CALLS } from '@/utils/constants/sla';

// Service level against the target; "insufficient" until enough calls resolve.
export const slaStateOf = (
  stats: Stats | undefined,
  target: number
): SlaState => {
  if (!stats || stats.answered + stats.abandoned < SLA_MIN_RESOLVED_CALLS)
    return 'insufficient';
  return stats.sla_percent < target ? 'below_target' : 'on_target';
};

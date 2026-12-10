import { Stats } from '@/@types/api';

export const SLA_MS = 20_000;
export const SLA_TARGET_OPTIONS = [60, 70, 80, 90, 95];
/** Too few resolved calls make the percentage meaningless. */
export const SLA_MIN_RESOLVED_CALLS = 5;

export type SlaState = 'on_target' | 'below_target' | 'insufficient';

export const slaStateOf = (
  stats: Stats | undefined,
  target: number
): SlaState => {
  if (!stats || stats.answered + stats.abandoned < SLA_MIN_RESOLVED_CALLS)
    return 'insufficient';
  return stats.sla_percent < target ? 'below_target' : 'on_target';
};

import { TimelinePoint } from '@/@types/api/runs.types';
import { ChartRange } from '@/@types/components/block/dashboard.types';
import {
  CHART_RANGE_MS,
  MAX_TICKS,
  TICK_STEPS_MS,
} from '@/utils/constants/chart';

// Axis ticks on round steps from the run start, capped at MAX_TICKS.
export const elapsedTicks = (start: number, from: number, to: number) => {
  const step =
    TICK_STEPS_MS.find((ms) => (to - from) / ms <= MAX_TICKS) ??
    TICK_STEPS_MS.at(-1)!;
  const ticks: number[] = [];
  for (
    let t = start + Math.ceil((from - start) / step) * step;
    t <= to;
    t += step
  )
    ticks.push(t);
  return ticks;
};

// Timeline points within the chosen range, ending at the latest point.
export const timelineInRange = (
  timeline: TimelinePoint[],
  range: ChartRange
) => {
  const last = timeline.at(-1)?.atMs ?? 0;
  return timeline.filter((point) => point.atMs >= last - CHART_RANGE_MS[range]);
};

import {
  ChartRange,
  ChartRangeOption,
  ChartSeries,
} from '@/@types/components/block/dashboard.types';
import { InfoItem } from '@/@types/components/shared.types';

// Series drawn on the queue activity chart.
export const CHART_SERIES: ChartSeries[] = [
  { key: 'inProgress', label: 'In progress', tone: 'progress' },
  { key: 'waiting', label: 'Waiting', tone: 'waiting' },
];

// Window length for each chart range.
export const CHART_RANGE_MS: Record<ChartRange, number> = {
  all: Infinity,
  '5m': 5 * 60_000,
  '1m': 60_000,
};

// Range options in the chart picker.
export const CHART_RANGES: ChartRangeOption[] = [
  { value: 'all', label: 'Whole run' },
  { value: '5m', label: 'Last 5 min' },
  { value: '1m', label: 'Last 1 min' },
];

// Legend entries explaining each chart series.
export const CHART_LEGEND: InfoItem[] = [
  {
    term: 'Waiting',
    text: 'Callers in the queue, not yet answered.',
    tone: 'waiting',
  },
  {
    term: 'In progress',
    text: 'Calls an agent has answered that have not ended.',
    tone: 'progress',
  },
];

// Candidate x-axis tick steps, smallest first.
export const TICK_STEPS_MS = [
  5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 900_000,
  1_800_000, 3_600_000,
];

// Most x-axis ticks the chart shows.
export const MAX_TICKS = 6;

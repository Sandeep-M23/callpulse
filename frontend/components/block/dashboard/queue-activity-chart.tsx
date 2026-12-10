'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RunSnapshot } from '@/@types/api';
import { FilterChips } from '@/components/shared/filter-chips';
import { Panel } from '@/components/shared/panel';
import { Tone, TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatDuration, formatElapsed } from '@/utils/helpers/format';

const SERIES: { key: 'inProgress' | 'waiting'; label: string; tone: Tone }[] = [
  { key: 'inProgress', label: 'In progress', tone: 'progress' },
  { key: 'waiting', label: 'Waiting', tone: 'waiting' },
];

type Range = 'all' | '5m' | '1m';
const RANGE_MS: Record<Range, number> = {
  all: Infinity,
  '5m': 5 * 60_000,
  '1m': 60_000,
};
const RANGES: { value: Range; label: string }[] = [
  { value: 'all', label: 'Whole run' },
  { value: '5m', label: 'Last 5 min' },
  { value: '1m', label: 'Last 1 min' },
];

// Tick spacing candidates; the first that gives at most ~6 ticks wins.
const TICK_STEPS_MS = [
  5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 900_000,
  1_800_000, 3_600_000,
];
const MAX_TICKS = 6;

/** Ticks on round offsets from the run start (0s, 30s, 1m, …) inside [from, to]. */
const elapsedTicks = (start: number, from: number, to: number) => {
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

interface TooltipContentProps {
  active?: boolean;
  label?: number;
  payload?: { dataKey: string; value: number }[];
  start: number;
  last: number;
}

const ChartTooltip = ({
  active,
  label,
  payload,
  start,
  last,
}: TooltipContentProps) => {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className='bg-popover shadow-card space-y-1.5 rounded-xl border p-3'>
      <div className='text-xs'>
        <span className='font-medium'>
          {formatElapsed(label - start)} into the run
        </span>
        <span className='text-muted-foreground'>
          {' · '}
          {label >= last ? 'latest' : `${formatDuration(last - label)} ago`}
        </span>
      </div>
      {SERIES.map((series) => (
        <div
          key={series.key}
          className='flex items-center justify-between gap-6 text-xs'
        >
          <span className='text-subtle-foreground flex items-center gap-1.5'>
            <span
              className={cn('size-2 rounded-full', TONES[series.tone].mark)}
            />
            {series.label}
          </span>
          <span className='text-sm font-semibold tabular-nums'>
            {payload.find((p) => p.dataKey === series.key)?.value ?? 0}
          </span>
        </div>
      ))}
    </div>
  );
};

/** Calls in progress and waiting over the run, filtered to a time range. */
export const QueueActivityChart = ({
  snapshot,
  className,
}: {
  snapshot: RunSnapshot;
  className?: string;
}) => {
  const [range, setRange] = useState<Range>('all');
  const { stats } = snapshot;
  const last = snapshot.timeline.at(-1)?.atMs ?? 0;
  const timeline = snapshot.timeline.filter(
    (point) => point.atMs >= last - RANGE_MS[range]
  );
  // Sim clock times (e.g. 23:51:30) mean nothing to a reader; show time since the run started.
  const start = snapshot.timeline[0]?.atMs ?? 0;
  const ticks = timeline.length
    ? elapsedTicks(start, timeline[0].atMs, last)
    : [];
  const current = { inProgress: stats.in_progress, waiting: stats.waiting };

  return (
    <Panel
      title='Queue activity'
      description='In progress and waiting, by time since the run started'
      className={className}
      action={
        <FilterChips
          label='Time range'
          value={range}
          options={RANGES}
          onChange={setRange}
        />
      }
      contentClassName='flex flex-col gap-4'
    >
      {/* Legend doubles as the current value of each series. */}
      <ul className='flex gap-8' aria-label='Legend'>
        {SERIES.map((series) => (
          <li key={series.key} className='space-y-0.5'>
            <span className='text-subtle-foreground flex items-center gap-1.5 text-xs'>
              <span
                className={cn(
                  'h-0.5 w-3.5 rounded-full',
                  TONES[series.tone].mark
                )}
              />
              {series.label} now
            </span>
            <span className='text-xl font-semibold tabular-nums'>
              {current[series.key]}
            </span>
          </li>
        ))}
      </ul>

      {timeline.length < 2 ? (
        <div className='text-muted-foreground grid min-h-56 flex-1 place-items-center text-sm'>
          {snapshot.timeline.length < 2
            ? 'Activity appears once calls start arriving.'
            : 'No activity in this range.'}
        </div>
      ) : (
        <div
          className='-mx-2 min-h-56 flex-1'
          role='img'
          aria-label='Area chart of calls in progress and waiting over time since the run started'
        >
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={timeline}
              margin={{ top: 4, right: 8, bottom: 0, left: -24 }}
            >
              <defs>
                {SERIES.map((series) => (
                  <linearGradient
                    key={series.key}
                    id={`fill-${series.key}`}
                    x1='0'
                    y1='0'
                    x2='0'
                    y2='1'
                  >
                    <stop
                      offset='0%'
                      stopColor={TONES[series.tone].stroke}
                      stopOpacity={0.18}
                    />
                    <stop
                      offset='100%'
                      stopColor={TONES[series.tone].stroke}
                      stopOpacity={0}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke='var(--border)' />
              <XAxis
                dataKey='atMs'
                type='number'
                scale='time'
                domain={['dataMin', 'dataMax']}
                ticks={ticks}
                tickFormatter={(value: number) => formatElapsed(value - start)}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                dy={6}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip
                content={<ChartTooltip start={start} last={last} />}
                cursor={{
                  stroke: 'var(--muted-foreground)',
                  strokeDasharray: '3 3',
                }}
                isAnimationActive={false}
              />
              {SERIES.map((series) => (
                <Area
                  key={series.key}
                  dataKey={series.key}
                  name={series.label}
                  type='stepAfter'
                  stroke={TONES[series.tone].stroke}
                  strokeWidth={2}
                  fill={`url(#fill-${series.key})`}
                  dot={false}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    stroke: '#ffffff',
                    fill: TONES[series.tone].stroke,
                  }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
};

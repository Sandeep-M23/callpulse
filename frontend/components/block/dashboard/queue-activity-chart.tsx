'use client';

import { useState } from 'react';
import { ChartArea } from 'lucide-react';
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
import { formatClock } from '@/utils/helpers/format';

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

const TEN_MINUTES_MS = 10 * 60_000;

interface TooltipContentProps {
  active?: boolean;
  label?: number;
  payload?: { dataKey: string; value: number }[];
}

const ChartTooltip = ({ active, label, payload }: TooltipContentProps) => {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className='bg-popover shadow-card space-y-1.5 rounded-xl border p-3'>
      <div className='text-muted-foreground text-xs font-medium'>
        {formatClock(label)} sim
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

/** Calls in progress and waiting over sim time, filtered to a time range. */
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
  const span = timeline.length ? last - timeline[0].atMs : 0;
  // Short spans need seconds, or neighbouring ticks repeat the same minute.
  const tickFormat = (value: number) =>
    span < TEN_MINUTES_MS ? formatClock(value) : formatClock(value).slice(0, 5);
  const current = { inProgress: stats.in_progress, waiting: stats.waiting };

  return (
    <Panel
      title='Queue activity'
      icon={ChartArea}
      description='In progress and waiting over sim time'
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
          aria-label='Area chart of calls in progress and waiting over simulated time'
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
                tickFormatter={tickFormat}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={56}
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
                content={<ChartTooltip />}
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

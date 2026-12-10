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
import { SegmentedControl } from '@/components/shared/segmented-control';
import { TrendPill } from '@/components/shared/trend-pill';
import { formatClock } from '@/utils/helpers/format';

const SERIES = [
  {
    key: 'inProgress',
    label: 'In progress',
    color: 'var(--series-in-progress)',
  },
  { key: 'waiting', label: 'Waiting', color: 'var(--series-waiting)' },
] as const;

type View = 'both' | 'inProgress' | 'waiting';
const VIEWS: { value: View; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'inProgress', label: 'In progress' },
  { value: 'waiting', label: 'Waiting' },
];

const TEN_MINUTES_MS = 10 * 60_000;

interface TooltipContentProps {
  active?: boolean;
  label?: number;
  payload?: { dataKey: string; value: number }[];
}

// Template tooltip: a raised card with the value large and the time below.
const ChartTooltip = ({ active, label, payload }: TooltipContentProps) => {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className='bg-popover text-popover-foreground space-y-1.5 rounded-2xl p-4 shadow-[0_2px_4px_#0b11204d]'>
      {SERIES.filter((s) => payload.some((p) => p.dataKey === s.key)).map(
        (series) => (
          <div
            key={series.key}
            className='flex items-center justify-between gap-6 text-sm'
          >
            <span className='text-subtle-foreground flex items-center gap-1.5'>
              <span
                className='size-1.5 rounded-full'
                style={{ background: series.color }}
              />
              {series.label}
            </span>
            <span className='text-lg font-medium tabular-nums'>
              {payload.find((p) => p.dataKey === series.key)?.value ?? 0}
            </span>
          </div>
        )
      )}
      <div className='text-subtle-foreground text-xs font-medium'>
        {formatClock(label)} sim
      </div>
    </div>
  );
};

/** Template "Total balance" card: calls in progress and waiting over sim time. */
export const QueueActivityChart = ({ snapshot }: { snapshot: RunSnapshot }) => {
  const [view, setView] = useState<View>('both');
  const { timeline, stats } = snapshot;
  const visible = SERIES.filter((s) => view === 'both' || s.key === view);
  const span = timeline.length
    ? timeline[timeline.length - 1].atMs - timeline[0].atMs
    : 0;
  // Short runs need seconds, or neighbouring ticks repeat the same minute.
  const tickFormat = (value: number) =>
    span < TEN_MINUTES_MS ? formatClock(value) : formatClock(value).slice(0, 5);

  return (
    <section
      aria-label='Queue activity'
      className='bg-card text-card-foreground flex min-w-0 flex-col gap-4 rounded-2xl p-5 sm:p-[30px]'
    >
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='space-y-3'>
          <div>
            <h2 className='text-sm font-medium'>Queue activity</h2>
            <div className='flex items-end gap-1.5'>
              <span className='text-4xl font-medium tracking-tight tabular-nums'>
                {stats.in_progress}
              </span>
              <TrendPill tone='accent' className='mb-2'>
                in progress now
              </TrendPill>
            </div>
          </div>
          <ul className='flex gap-4 text-xs' aria-label='Legend'>
            {SERIES.map((series) => (
              <li
                key={series.key}
                className='text-subtle-foreground flex items-center gap-1.5'
              >
                <span
                  className='size-1.5 rounded-full'
                  style={{ background: series.color }}
                />
                {series.label}
              </li>
            ))}
          </ul>
        </div>
        <SegmentedControl
          label='Series shown'
          value={view}
          options={VIEWS}
          onChange={setView}
        />
      </div>

      {timeline.length < 2 ? (
        <div className='text-muted-foreground grid h-64 place-items-center text-sm'>
          Activity appears once calls start arriving.
        </div>
      ) : (
        <div
          className='-mx-2 h-64 sm:h-72'
          role='img'
          aria-label='Area chart of calls in progress and waiting over simulated time'
        >
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={timeline}
              margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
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
                      stopColor={series.color}
                      stopOpacity={0.35}
                    />
                    <stop
                      offset='100%'
                      stopColor={series.color}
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
                tick={{
                  fill: 'var(--muted-foreground)',
                  fontSize: 10,
                  letterSpacing: 0.8,
                }}
                tickLine={false}
                axisLine={false}
                minTickGap={48}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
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
              {visible.map((series) => (
                <Area
                  key={series.key}
                  dataKey={series.key}
                  name={series.label}
                  type='stepAfter'
                  stroke={series.color}
                  strokeWidth={2}
                  fill={`url(#fill-${series.key})`}
                  dot={false}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: '#ffffff',
                    fill: series.color,
                  }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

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
import { Panel } from '@/components/shared/panel';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { cn } from '@/lib/utils';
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

const ChartTooltip = ({ active, label, payload }: TooltipContentProps) => {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className='bg-popover shadow-card space-y-1.5 rounded-xl border p-3'>
      <div className='text-muted-foreground text-xs font-medium'>
        {formatClock(label)} sim
      </div>
      {SERIES.filter((s) => payload.some((p) => p.dataKey === s.key)).map(
        (series) => (
          <div
            key={series.key}
            className='flex items-center justify-between gap-6 text-xs'
          >
            <span className='text-subtle-foreground flex items-center gap-1.5'>
              <span
                className='size-2 rounded-full'
                style={{ background: series.color }}
              />
              {series.label}
            </span>
            <span className='text-sm font-semibold tabular-nums'>
              {payload.find((p) => p.dataKey === series.key)?.value ?? 0}
            </span>
          </div>
        )
      )}
    </div>
  );
};

/** Queue depth and calls in progress over sim time, with the run's call mix below. */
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

  const segments = [
    { label: 'Waiting', value: stats.waiting, className: 'bg-series-waiting' },
    {
      label: 'In progress',
      value: stats.in_progress,
      className: 'bg-series-in-progress',
    },
    {
      label: 'Completed',
      value: stats.answered - stats.in_progress,
      className: 'bg-status-good',
    },
    {
      label: 'Abandoned',
      value: stats.abandoned,
      className: 'bg-status-critical',
    },
  ];
  const other = Math.max(
    0,
    stats.total_calls - segments.reduce((sum, s) => sum + s.value, 0)
  );
  if (other)
    segments.push({
      label: 'Unanswered',
      value: other,
      className: 'bg-status-warning',
    });

  return (
    <Panel
      id='activity'
      title='Queue activity'
      description='Calls in progress and waiting over simulated time'
      action={
        <SegmentedControl
          label='Series shown'
          value={view}
          options={VIEWS}
          onChange={setView}
        />
      }
      contentClassName='space-y-5'
    >
      <ul className='flex gap-5 text-xs' aria-label='Legend'>
        {SERIES.map((series) => (
          <li
            key={series.key}
            className='text-subtle-foreground flex items-center gap-1.5'
          >
            <span
              className='size-2 rounded-full'
              style={{ background: series.color }}
            />
            {series.label}
          </li>
        ))}
      </ul>

      {timeline.length < 2 ? (
        <div className='text-muted-foreground grid h-60 place-items-center text-sm'>
          Activity appears once calls start arriving.
        </div>
      ) : (
        <div
          className='-mx-2 h-60'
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
                      stopOpacity={0.22}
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
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={48}
                dy={8}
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

      <div className='border-border space-y-3 border-t pt-4'>
        <div className='flex items-baseline justify-between'>
          <h3 className='text-sm font-medium'>Calls in this run</h3>
          <span className='text-lg font-semibold tabular-nums'>
            {stats.total_calls}
          </span>
        </div>
        <div
          className='bg-surface-track flex h-1.5 gap-0.5 overflow-hidden rounded-full'
          role='img'
          aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}
        >
          {stats.total_calls > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => (
                <div
                  key={s.label}
                  className={cn(
                    'h-full first:rounded-l-full last:rounded-r-full',
                    s.className
                  )}
                  style={{ width: `${(s.value / stats.total_calls) * 100}%` }}
                  title={`${s.label}: ${s.value}`}
                />
              ))}
        </div>
        <ul className='flex flex-wrap gap-x-5 gap-y-2 text-xs'>
          {segments.map((s) => (
            <li
              key={s.label}
              className='text-subtle-foreground flex items-center gap-1.5'
            >
              <span
                className={cn('size-2 rounded-full', s.className)}
                aria-hidden
              />
              {s.label}
              <span className='text-foreground font-semibold tabular-nums'>
                {s.value}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
};

'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TimelinePoint } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { formatClock } from '@/utils/helpers/format';

const SERIES = [
  { key: 'waiting', label: 'Waiting', color: 'var(--series-waiting)' },
  {
    key: 'inProgress',
    label: 'In progress',
    color: 'var(--series-in-progress)',
  },
] as const;

interface TooltipContentProps {
  active?: boolean;
  label?: number;
  payload?: { dataKey: string; value: number }[];
}

const ChartTooltip = ({ active, label, payload }: TooltipContentProps) => {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className='bg-popover text-popover-foreground rounded-lg border px-3 py-2 text-xs shadow-md'>
      <div className='text-muted-foreground mb-1 font-mono'>
        {formatClock(label)} sim
      </div>
      {SERIES.map((series) => {
        const point = payload.find((p) => p.dataKey === series.key);
        return (
          <div
            key={series.key}
            className='flex items-center justify-between gap-6'
          >
            <span className='flex items-center gap-2'>
              <span
                className='h-0.5 w-3 rounded-full'
                style={{ background: series.color }}
              />
              {series.label}
            </span>
            <span className='font-medium tabular-nums'>
              {point?.value ?? 0}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const TEN_MINUTES_MS = 10 * 60_000;

/** Queue depth and calls in progress across the run, on the simulated clock. */
export const QueueActivityChart = ({
  timeline,
}: {
  timeline: TimelinePoint[];
}) => {
  const span = timeline.length
    ? timeline[timeline.length - 1].atMs - timeline[0].atMs
    : 0;
  // Short runs need seconds, or neighbouring ticks repeat the same minute.
  const tickFormat = (value: number) =>
    span < TEN_MINUTES_MS ? formatClock(value) : formatClock(value).slice(0, 5);

  return (
    <Panel
      title='Queue activity'
      description='Calls waiting and in progress over simulated time'
      action={
        <ul className='flex items-center gap-4 text-xs' aria-label='Legend'>
          {SERIES.map((series) => (
            <li
              key={series.key}
              className='text-muted-foreground flex items-center gap-1.5'
            >
              <span
                className='h-0.5 w-4 rounded-full'
                style={{ background: series.color }}
              />
              {series.label}
            </li>
          ))}
        </ul>
      }
    >
      {timeline.length < 2 ? (
        <div className='text-muted-foreground grid h-64 place-items-center text-sm'>
          Activity appears once calls start arriving.
        </div>
      ) : (
        <div
          className='h-64'
          role='img'
          aria-label='Line chart of calls waiting and in progress over time'
        >
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart
              data={timeline}
              margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
            >
              <CartesianGrid vertical={false} stroke='var(--border)' />
              <XAxis
                dataKey='atMs'
                type='number'
                scale='time'
                domain={['dataMin', 'dataMax']}
                tickFormatter={tickFormat}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: 'var(--border)' }}
                minTickGap={48}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={40}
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
                <Line
                  key={series.key}
                  dataKey={series.key}
                  name={series.label}
                  type='stepAfter'
                  stroke={series.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
};

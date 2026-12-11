'use client';

import {
  ChartRange,
  QueueActivityChartProps,
} from '@/@types/components/block/dashboard.types';
import { EmptyNotice } from '@/components/shared/emptyNotice/emptyNotice';
import { Panel } from '@/components/shared/panel/panel';
import { FilterSelect } from '@/components/shared/select/filterSelect';
import { cn } from 'cn';
import {
  CHART_LEGEND,
  CHART_RANGES,
  CHART_SERIES,
} from '@/utils/constants/chart';
import { TONES } from '@/utils/constants/tones';
import { elapsedTicks, timelineInRange } from '@/utils/helpers/chart';
import { formatElapsed } from '@/utils/helpers/format';
import { ChartArea, Clock3, History } from 'lucide-react';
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
import { ChartTooltip } from './chartTooltip';

// Calls in progress and waiting over the run, filtered to a time range.
export const QueueActivityChart = ({
  snapshot,
  className,
}: QueueActivityChartProps) => {
  const [range, setRange] = useState<ChartRange>('all');
  const { stats } = snapshot;
  const last = snapshot.timeline.at(-1)?.atMs ?? 0;
  const timeline = timelineInRange(snapshot.timeline, range);
  const start = snapshot.timeline[0]?.atMs ?? 0;
  const ticks = timeline.length
    ? elapsedTicks(start, timeline[0].atMs, last)
    : [];
  const current = { inProgress: stats.in_progress, waiting: stats.waiting };

  return (
    <Panel
      title='Calls over time'
      description='Waiting and in-progress calls since the run started'
      info={{
        title: 'Calls over time',
        summary:
          'How many calls were waiting and how many were in progress at each moment of the run.',
        items: CHART_LEGEND,
        note: 'The time axis counts from the start of the run. Hover over the chart for exact numbers.',
      }}
      className={className}
      action={
        <FilterSelect
          label='Time range'
          caption='Range'
          icon={Clock3}
          value={range}
          defaultValue='all'
          options={CHART_RANGES}
          onChange={setRange}
        />
      }
      contentClassName='flex flex-col gap-4'
    >
      <ul className='flex gap-8' aria-label='Legend'>
        {CHART_SERIES.map((series) => (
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
        <EmptyNotice
          className='min-h-56 flex-1'
          {...(snapshot.timeline.length < 2
            ? {
                icon: ChartArea,
                title: 'No activity yet',
                description:
                  'The chart fills in as soon as the first calls arrive.',
              }
            : {
                icon: History,
                title: 'Nothing in this time range',
                description: 'Choose a longer range to see earlier activity.',
              })}
        />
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
                {CHART_SERIES.map((series) => (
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
              {CHART_SERIES.map((series) => (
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

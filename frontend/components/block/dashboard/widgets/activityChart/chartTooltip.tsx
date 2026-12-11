import { ChartTooltipProps } from '@/@types/components/block/dashboard.types';
import { cn } from 'cn';
import { CHART_SERIES } from '@/utils/constants/chart';
import { TONES } from '@/utils/constants/tones';
import { formatDuration, formatElapsed } from '@/utils/helpers/format';

// Chart hover card: time into the run and each series value.
export const ChartTooltip = ({
  active,
  label,
  payload,
  start,
  last,
}: ChartTooltipProps) => {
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
      {CHART_SERIES.map((series) => (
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

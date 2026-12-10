import { Stats } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { cn } from '@/lib/utils';

interface Segment {
  key: string;
  label: string;
  value: number;
  className: string;
}

/** Every call in the run, split by its current state (one stacked bar). */
export const CallStateBar = ({ stats }: { stats: Stats }) => {
  const completed = stats.answered - stats.in_progress;
  const segments: Segment[] = [
    {
      key: 'waiting',
      label: 'Waiting',
      value: stats.waiting,
      className: 'bg-series-waiting',
    },
    {
      key: 'in_progress',
      label: 'In progress',
      value: stats.in_progress,
      className: 'bg-series-in-progress',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: completed,
      className: 'bg-status-good',
    },
    {
      key: 'abandoned',
      label: 'Abandoned',
      value: stats.abandoned,
      className: 'bg-status-critical',
    },
  ];
  // Calls that ended "completed" without an answer fit none of the above.
  const other = Math.max(
    0,
    stats.total_calls - segments.reduce((sum, s) => sum + s.value, 0)
  );
  if (other) {
    segments.push({
      key: 'other',
      label: 'Ended unanswered',
      value: other,
      className: 'bg-status-warning',
    });
  }
  const total = stats.total_calls;

  return (
    <Panel
      title='Calls in this run'
      description='Every call by its current state'
      action={
        <div className='text-right'>
          <div className='text-2xl font-semibold tabular-nums'>{total}</div>
          <div className='text-muted-foreground text-xs'>total</div>
        </div>
      }
    >
      <div
        className='bg-muted flex h-3 gap-0.5 overflow-hidden rounded-full'
        role='img'
        aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}
      >
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.key}
                className={cn(
                  'h-full first:rounded-l-full last:rounded-r-full',
                  s.className
                )}
                style={{ width: `${(s.value / total) * 100}%` }}
                title={`${s.label}: ${s.value}`}
              />
            ))}
      </div>
      <ul className='mt-4 flex flex-wrap gap-x-8 gap-y-2'>
        {segments.map((s) => (
          <li key={s.key} className='flex items-center gap-2 text-sm'>
            <span className='text-muted-foreground flex items-center gap-2'>
              <span
                className={cn('size-2 rounded-sm', s.className)}
                aria-hidden
              />
              {s.label}
            </span>
            <span className='font-medium tabular-nums'>
              {s.value}
              <span className='text-muted-foreground ml-1.5 text-xs font-normal'>
                {total ? `${Math.round((s.value / total) * 100)}%` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
};

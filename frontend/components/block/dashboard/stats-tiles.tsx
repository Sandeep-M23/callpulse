import { Stats } from '@/@types/api';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatPercent } from '@/utils/helpers/format';
import {
  AGENT_STATUS_ORDER,
  agentStatusDotClass,
  agentStatusLabel,
} from './status-badge';

interface StatsTilesProps {
  stats: Stats;
  slaThreshold: number;
  slaBreached: boolean;
}

const Tile = ({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'warning';
}) => (
  <Card
    className={cn('gap-1 py-4', tone === 'warning' && 'border-rose-500/50')}
  >
    <CardContent className='space-y-1 px-4'>
      <div className='text-muted-foreground text-xs font-medium'>{label}</div>
      <div
        className={cn(
          'text-2xl font-semibold tabular-nums',
          tone === 'warning' && 'text-rose-600 dark:text-rose-400'
        )}
      >
        {value}
      </div>
      {hint && <div className='text-muted-foreground text-xs'>{hint}</div>}
    </CardContent>
  </Card>
);

export const StatsTiles = ({
  stats,
  slaThreshold,
  slaBreached,
}: StatsTilesProps) => {
  const agentTotal = AGENT_STATUS_ORDER.reduce(
    (sum, s) => sum + stats.agents[s],
    0
  );

  return (
    <section aria-label='Run metrics' className='space-y-3'>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7'>
        <Tile label='Waiting' value={stats.waiting} />
        <Tile label='In progress' value={stats.in_progress} />
        <Tile label='Answered' value={stats.answered} />
        <Tile label='Abandoned' value={stats.abandoned} />
        <Tile label='Total calls' value={stats.total_calls} />
        <Tile
          label='Avg wait'
          value={`${stats.avg_wait_seconds.toFixed(1)}s`}
        />
        <Tile
          label='Service level'
          value={formatPercent(stats.sla_percent)}
          hint={`≤ 20s · target ${slaThreshold}%`}
          tone={slaBreached ? 'warning' : undefined}
        />
      </div>

      <div className='space-y-2'>
        <div
          className='bg-muted flex h-2 overflow-hidden rounded-full'
          aria-hidden
        >
          {agentTotal > 0 &&
            AGENT_STATUS_ORDER.map((status) => (
              <div
                key={status}
                className={agentStatusDotClass[status]}
                style={{
                  width: `${(stats.agents[status] / agentTotal) * 100}%`,
                }}
              />
            ))}
        </div>
        <ul className='flex flex-wrap gap-x-4 gap-y-1 text-sm'>
          {AGENT_STATUS_ORDER.map((status) => (
            <li key={status} className='flex items-center gap-1.5'>
              <span
                className={cn(
                  'size-2 rounded-full',
                  agentStatusDotClass[status]
                )}
              />
              <span className='text-muted-foreground'>
                {agentStatusLabel(status)}
              </span>
              <span className='font-medium tabular-nums'>
                {stats.agents[status]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

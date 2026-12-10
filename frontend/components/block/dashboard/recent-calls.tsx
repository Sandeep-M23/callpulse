import { RecentCall } from '@/@types/api';
import { BandedColumn, BandedTable } from '@/components/shared/banded-table';
import { Panel } from '@/components/shared/panel';
import { cn } from '@/lib/utils';
import { formatClock, formatDuration, shortId } from '@/utils/helpers/format';
import { OutcomeBadge } from './status-badge';

const SLA_MS = 20_000;

export const RecentCalls = ({
  runId,
  calls,
}: {
  runId: string;
  calls: RecentCall[];
}) => {
  const columns: BandedColumn<RecentCall>[] = [
    {
      key: 'call',
      header: 'Call & last event',
      cell: (c) => (
        <span className='block'>
          <span className='block text-sm font-medium'>
            #{shortId(c.callId, runId)}
          </span>
          <span className='text-muted-foreground block text-[11px] tabular-nums'>
            {formatClock(c.lastEventMs)} sim
          </span>
        </span>
      ),
    },
    {
      key: 'outcome',
      header: 'Outcome',
      align: 'center',
      cell: (c) => <OutcomeBadge outcome={c.outcome} />,
    },
    {
      key: 'agent',
      header: 'Agent',
      align: 'center',
      hideBelow: 'sm',
      cell: (c) => (c.agentId ? shortId(c.agentId, runId) : '–'),
    },
    {
      key: 'wait',
      header: 'Wait',
      align: 'right',
      cell: (c) => (
        <span
          className={cn(
            'text-sm font-medium tabular-nums',
            c.waitMs !== null &&
              c.waitMs > SLA_MS &&
              'text-status-critical-text'
          )}
        >
          {formatDuration(c.waitMs)}
        </span>
      ),
    },
  ];

  return (
    <Panel
      id='calls'
      title='Recent calls'
      description='Answered or ended, latest activity first'
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid min-h-40 place-items-center text-sm'>
          No answered or ended calls yet.
        </p>
      ) : (
        <div className='max-h-[420px] overflow-y-auto'>
          <BandedTable
            label='Recent calls'
            columns={columns}
            rows={calls}
            rowKey={(c) => c.callId}
          />
        </div>
      )}
    </Panel>
  );
};

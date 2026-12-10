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
      header: 'Call',
      cell: (c) => `#${shortId(c.callId, runId)}`,
    },
    {
      key: 'outcome',
      header: 'Outcome',
      cell: (c) => <OutcomeBadge outcome={c.outcome} />,
    },
    {
      key: 'agent',
      header: 'Agent',
      cell: (c) => (c.agentId ? shortId(c.agentId, runId) : '–'),
      className: 'text-subtle-foreground',
    },
    {
      key: 'wait',
      header: 'Wait',
      align: 'right',
      cell: (c) => (
        <span
          className={cn(
            'tabular-nums',
            c.waitMs !== null &&
              c.waitMs > SLA_MS &&
              'text-status-critical font-medium'
          )}
        >
          {formatDuration(c.waitMs)}
        </span>
      ),
    },
    {
      key: 'last',
      header: 'Last event',
      align: 'right',
      hideBelow: 'sm',
      cell: (c) => (
        <span className='tabular-nums'>{formatClock(c.lastEventMs)}</span>
      ),
      className: 'text-subtle-foreground',
    },
  ];

  return (
    <Panel
      title='Recent calls'
      description='Answered or ended, latest activity first'
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid min-h-40 place-items-center text-sm'>
          No answered or ended calls yet.
        </p>
      ) : (
        <div className='max-h-[460px] overflow-y-auto'>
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

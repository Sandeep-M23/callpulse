import { RecentCall } from '@/@types/api';
import { BandedColumn, BandedTable } from '@/components/shared/banded-table';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatClock, formatDuration, shortId } from '@/utils/helpers/format';
import { SLA_MS } from './sla';
import { OutcomeBadge } from './status-badge';

interface RecentCallsProps {
  runId: string;
  calls: RecentCall[];
  className?: string;
}

export const RecentCalls = ({ runId, calls, className }: RecentCallsProps) => {
  const columns: BandedColumn<RecentCall>[] = [
    {
      key: 'call',
      header: 'Call',
      cell: (c) => (
        <span className='text-[13px] font-medium'>
          #{shortId(c.callId, runId)}
        </span>
      ),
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
      key: 'last',
      header: 'Last event',
      hideBelow: 'sm',
      cell: (c) => `${formatClock(c.lastEventMs)} sim`,
      className: 'text-muted-foreground tabular-nums',
    },
    {
      key: 'wait',
      header: 'Wait',
      align: 'right',
      cell: (c) => (
        <span
          className={cn(
            'text-[13px] font-semibold tabular-nums',
            c.waitMs !== null && c.waitMs > SLA_MS && TONES.critical.text
          )}
        >
          {formatDuration(c.waitMs)}
        </span>
      ),
    },
  ];

  return (
    <Panel
      title='Recent calls'
      meta={calls.length}
      className={className}
      scroll
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-24 place-items-center text-sm'>
          No answered or ended calls yet.
        </p>
      ) : (
        <BandedTable
          label='Recent calls'
          columns={columns}
          rows={calls}
          rowKey={(c) => c.callId}
        />
      )}
    </Panel>
  );
};

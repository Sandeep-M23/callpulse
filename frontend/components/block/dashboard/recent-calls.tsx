'use client';

import { useState } from 'react';
import { History } from 'lucide-react';
import { RecentCall, RecentOutcome } from '@/@types/api';
import { BandedColumn, BandedTable } from '@/components/shared/banded-table';
import { FilterChips } from '@/components/shared/filter-chips';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';
import { SLA_MS } from './sla';
import { OUTCOME, OutcomeBadge } from './status-badge';

type Filter = 'all' | RecentOutcome;
const FILTER_ORDER: RecentOutcome[] = [
  'completed',
  'in_progress',
  'abandoned',
  'anomaly',
];

interface RecentCallsProps {
  runId: string;
  calls: RecentCall[];
  className?: string;
}

export const RecentCalls = ({ runId, calls, className }: RecentCallsProps) => {
  const [filter, setFilter] = useState<Filter>('all');
  const countOf = (outcome: RecentOutcome) =>
    calls.filter((c) => c.outcome === outcome).length;
  const visible =
    filter === 'all' ? calls : calls.filter((c) => c.outcome === filter);

  const columns: BandedColumn<RecentCall>[] = [
    {
      key: 'call',
      header: 'Call',
      cell: (c) => (
        <span className='font-medium'>#{shortId(c.callId, runId)}</span>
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
      key: 'wait',
      header: 'Wait',
      align: 'right',
      cell: (c) => (
        <span
          className={cn(
            'font-semibold tabular-nums',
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
      icon={History}
      description='Answered or ended, latest first'
      className={className}
      contentClassName='pt-0'
      scroll
      toolbar={
        <FilterChips
          label='Outcome'
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: calls.length },
            // Only outcomes that occur, so the row stays short.
            ...FILTER_ORDER.filter((o) => countOf(o) > 0 || o === filter).map(
              (o) => ({
                value: o,
                label: OUTCOME[o].label,
                count: countOf(o),
              })
            ),
          ]}
        />
      }
    >
      {visible.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-32 place-items-center text-sm'>
          {calls.length
            ? 'No calls match this filter.'
            : 'No answered or ended calls yet.'}
        </p>
      ) : (
        <BandedTable
          label='Recent calls'
          columns={columns}
          rows={visible}
          rowKey={(c) => c.callId}
        />
      )}
    </Panel>
  );
};

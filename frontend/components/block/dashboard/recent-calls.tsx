'use client';

import { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { AgentView, RecentCall, RecentOutcome } from '@/@types/api';
import { Avatar, initials } from '@/components/shared/avatar';
import { BandedColumn, BandedTable } from '@/components/shared/banded-table';
import { FilterChips } from '@/components/shared/filter-chips';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { agentLabel, callLabel, formatDuration } from '@/utils/helpers/format';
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
  /** Roster, to show agent names instead of ids. */
  agents: AgentView[];
  className?: string;
}

export const RecentCalls = ({
  runId,
  calls,
  agents,
  className,
}: RecentCallsProps) => {
  const names = new Map(agents.map((a) => [a.agentId, a.name]));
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
        <span className='flex items-center gap-2.5'>
          <Avatar>
            <PhoneCall className='size-3.5' />
          </Avatar>
          <span className='font-medium'>{callLabel(c.callId, runId)}</span>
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
      cell: (c) => {
        if (!c.agentId)
          return <span className='text-muted-foreground'>No agent</span>;
        const name = agentLabel(c.agentId, runId, names);
        return (
          <span className='flex items-center gap-2.5'>
            <Avatar>{initials(name)}</Avatar>
            <span className='text-subtle-foreground'>{name}</span>
          </span>
        );
      },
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

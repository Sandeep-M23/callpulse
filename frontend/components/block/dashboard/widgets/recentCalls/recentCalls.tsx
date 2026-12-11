'use client';

import { RecentCall } from '@/@types/api/runs.types';
import {
  OutcomeFilter,
  RecentCallsProps,
} from '@/@types/components/block/dashboard.types';
import { BandedColumn } from '@/@types/components/shared.types';
import { Avatar } from '@/components/shared/avatar/avatar';
import { EmptyNotice } from '@/components/shared/emptyNotice/emptyNotice';
import { Panel } from '@/components/shared/panel/panel';
import { FilterSelect } from '@/components/shared/select/filterSelect';
import { BandedTable } from '@/components/shared/table/bandedTable';
import { cn } from 'cn';
import {
  OUTCOME,
  OUTCOME_FILTER_ORDER,
  OUTCOME_LEGEND,
} from '@/utils/constants/calls';
import { SLA_MS } from '@/utils/constants/sla';
import { TONES } from '@/utils/constants/tones';
import { countByOutcome } from '@/utils/helpers/calls';
import {
  agentLabel,
  callLabel,
  formatDuration,
  initials,
} from '@/utils/helpers/format';
import { PhoneCall, PhoneOff, SearchX } from 'lucide-react';
import { useState } from 'react';
import { IndicatorBadge } from '@/components/block/dashboard/widgets/badges/indicatorBadge';

// Recent calls table, filterable by outcome.
export const RecentCalls = ({
  runId,
  calls,
  agents,
  className,
}: RecentCallsProps) => {
  const [filter, setFilter] = useState<OutcomeFilter>('all');

  const names = new Map(agents.map((a) => [a.agentId, a.name]));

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
      cell: (c) => <IndicatorBadge indicator={OUTCOME[c.outcome]} />,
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
      header: 'Wait time',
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
      description='Latest answered and ended calls, newest first'
      info={{
        title: 'Recent calls',
        summary:
          'Calls that have been answered or have ended. Wait time is how long the caller held before an agent answered.',
        items: OUTCOME_LEGEND,
        note: 'Wait times over the 20 second target are shown in red.',
      }}
      className={className}
      contentClassName='pt-0'
      scroll
      action={
        <FilterSelect
          label='Filter by outcome'
          caption='Outcome'
          value={filter}
          defaultValue='all'
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: calls.length },
            ...OUTCOME_FILTER_ORDER.filter(
              (o) => countByOutcome(calls, o) > 0 || o === filter
            ).map((o) => ({
              value: o,
              label: OUTCOME[o].label,
              count: countByOutcome(calls, o),
              tone: OUTCOME[o].tone,
            })),
          ]}
        />
      }
    >
      {visible.length === 0 ? (
        calls.length ? (
          <EmptyNotice
            icon={SearchX}
            title='No calls with this outcome'
            description='Pick another outcome in the filter to see more calls.'
          />
        ) : (
          <EmptyNotice
            icon={PhoneOff}
            title='No calls yet'
            description='Calls show up here once an agent answers or a call ends.'
          />
        )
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

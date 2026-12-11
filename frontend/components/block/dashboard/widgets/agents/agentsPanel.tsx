'use client';

import {
  AgentFilter,
  AgentsPanelProps,
} from '@/@types/components/block/dashboard.types';
import { EmptyNotice } from '@/components/shared/emptyNotice/emptyNotice';
import { Panel } from '@/components/shared/panel/panel';
import { FilterSelect } from '@/components/shared/select/filterSelect';
import {
  AGENT_STATUS,
  AGENT_STATUS_LEGEND,
  AGENT_STATUS_ORDER,
  RING_SIZE,
} from '@/utils/constants/agents';
import { TONES } from '@/utils/constants/tones';
import { countAgentsByStatus } from '@/utils/helpers/agents';
import { cn } from 'cn';
import { UserX, Users } from 'lucide-react';
import { useState } from 'react';
import { AgentRow } from './agentRow';
import { StatusRings } from './statusRings';

// Agent status card: status rings, counts and a filterable agent list.
export const AgentsPanel = ({
  runId,
  agents,
  clockMs,
  className,
}: AgentsPanelProps) => {
  const [filter, setFilter] = useState<AgentFilter>('all');
  const counts = countAgentsByStatus(agents);
  const reporting = agents.filter((a) => a.status).length;
  const visible =
    filter === 'all' ? agents : agents.filter((a) => a.status === filter);

  return (
    <Panel
      title='Agent status'
      description={
        filter === 'all'
          ? `${agents.length} agents and what they are doing now`
          : `Showing ${counts[filter]} of ${agents.length} agents`
      }
      info={{
        title: 'Agent status',
        summary:
          'Every agent in this run and what they are doing right now. The ring shows how the team is split.',
        items: AGENT_STATUS_LEGEND,
        note: 'Use the filter in the top right to show one status. The time under each name is how long they have had that status.',
      }}
      className={className}
      contentClassName='flex flex-col gap-4'
      action={
        <FilterSelect
          label='Filter by status'
          caption='Status'
          value={filter}
          defaultValue='all'
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: agents.length },
            ...AGENT_STATUS_ORDER.map((status) => ({
              value: status,
              label: AGENT_STATUS[status].label,
              count: counts[status],
              tone: AGENT_STATUS[status].tone,
            })),
          ]}
        />
      }
    >
      <div className='flex items-center gap-5'>
        <div
          className='relative shrink-0'
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          <StatusRings counts={counts} total={reporting} />
          <div className='absolute inset-0 grid place-items-center text-center'>
            <div>
              <div className='text-lg leading-none font-semibold tabular-nums'>
                {reporting}
              </div>
              <div className='text-muted-foreground mt-0.5 text-[10px] leading-none'>
                agents
              </div>
            </div>
          </div>
        </div>
        <ul className='flex-1 space-y-2' aria-label='Agents by status'>
          {AGENT_STATUS_ORDER.map((status) => (
            <li
              key={status}
              className='flex items-center justify-between gap-2 px-1 text-xs'
            >
              <span className='text-subtle-foreground flex items-center gap-1.5 whitespace-nowrap'>
                <span
                  className={cn(
                    'size-2 rounded-full',
                    TONES[AGENT_STATUS[status].tone].mark
                  )}
                  aria-hidden
                />
                {AGENT_STATUS[status].label}
              </span>
              <span className='font-semibold tabular-nums'>
                {counts[status]}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <ul className='divide-border -mx-5 min-h-0 flex-1 divide-y overflow-y-auto border-t px-5'>
        {visible.length === 0 && (
          <li>
            {agents.length ? (
              <EmptyNotice
                icon={UserX}
                title={`No agents ${filter === 'all' ? '' : AGENT_STATUS[filter].label.toLowerCase()}`}
                description='Nobody has this status right now. Pick another status in the filter.'
              />
            ) : (
              <EmptyNotice
                icon={Users}
                title='No agents yet'
                description='Agents appear here as soon as they sign in.'
              />
            )}
          </li>
        )}
        {visible.map((agent) => (
          <AgentRow
            key={agent.agentId}
            agent={agent}
            runId={runId}
            clockMs={clockMs}
          />
        ))}
      </ul>
    </Panel>
  );
};

'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { AgentStatus, AgentView } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';
import {
  AGENT_STATUS,
  AGENT_STATUS_ORDER,
  AgentStatusBadge,
} from './status-badge';

type Filter = 'all' | AgentStatus;

const SIZE = 104;
const STROKE = 7;
const RING_GAP = 4;

/** One concentric arc per status, coloured by the shared concept tones. */
const StatusRings = ({
  counts,
  total,
}: {
  counts: Record<AgentStatus, number>;
  total: number;
}) => (
  <svg
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    className='size-full'
    role='img'
    aria-label={AGENT_STATUS_ORDER.map(
      (s) => `${AGENT_STATUS[s].label} ${counts[s]}`
    ).join(', ')}
  >
    {AGENT_STATUS_ORDER.map((status, index) => {
      const radius = SIZE / 2 - STROKE / 2 - index * (STROKE + RING_GAP);
      const circumference = 2 * Math.PI * radius;
      const fraction = total ? counts[status] / total : 0;
      return (
        <g key={status}>
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={radius}
            fill='none'
            stroke='var(--surface-track)'
            strokeWidth={STROKE}
          />
          {fraction > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={radius}
              fill='none'
              stroke={TONES[AGENT_STATUS[status].tone].stroke}
              strokeWidth={STROKE}
              strokeLinecap='round'
              strokeDasharray={`${fraction * circumference} ${circumference}`}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          )}
        </g>
      );
    })}
  </svg>
);

const initials = (name: string | null, fallback: string) =>
  (name ?? fallback)
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

interface AgentsPanelProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
  className?: string;
}

/** Status rings with a legend that filters the agent list below. */
export const AgentsPanel = ({
  runId,
  agents,
  clockMs,
  className,
}: AgentsPanelProps) => {
  const [filter, setFilter] = useState<Filter>('all');
  const counts = Object.fromEntries(
    AGENT_STATUS_ORDER.map((status) => [
      status,
      agents.filter((a) => a.status === status).length,
    ])
  ) as Record<AgentStatus, number>;
  const reporting = agents.filter((a) => a.status).length;
  const visible =
    filter === 'all' ? agents : agents.filter((a) => a.status === filter);
  // Clicking the active status again clears the filter.
  const toggle = (status: AgentStatus) =>
    setFilter(filter === status ? 'all' : status);

  return (
    <Panel
      title='Agents'
      icon={Users}
      description={
        filter === 'all'
          ? `${agents.length} agents`
          : `Showing ${AGENT_STATUS[filter].label.toLowerCase()}`
      }
      className={className}
      contentClassName='flex flex-col gap-4'
      action={
        filter !== 'all' && (
          <button
            type='button'
            onClick={() => setFilter('all')}
            className='text-primary text-xs font-medium hover:underline'
          >
            Show all
          </button>
        )
      }
    >
      <div className='flex items-center gap-4'>
        <div
          className='relative shrink-0'
          style={{ width: SIZE, height: SIZE }}
        >
          <StatusRings counts={counts} total={reporting} />
          <div className='absolute inset-0 grid place-items-center text-center'>
            <div>
              <div className='text-xl leading-none font-semibold tabular-nums'>
                {reporting}
              </div>
              <div className='text-muted-foreground text-[10px]'>reporting</div>
            </div>
          </div>
        </div>
        <ul
          className='flex-1 space-y-0.5'
          role='radiogroup'
          aria-label='Filter agents by status'
        >
          {AGENT_STATUS_ORDER.map((status) => {
            const active = filter === status;
            return (
              <li key={status}>
                <button
                  type='button'
                  role='radio'
                  aria-checked={active}
                  onClick={() => toggle(status)}
                  className={cn(
                    'focus-visible:ring-ring flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs outline-none focus-visible:ring-2',
                    active ? 'bg-secondary text-primary' : 'hover:bg-muted'
                  )}
                >
                  <span
                    className={cn(
                      'flex items-center gap-1.5 whitespace-nowrap',
                      !active && 'text-subtle-foreground'
                    )}
                  >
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
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <ul className='divide-border -mx-5 min-h-0 flex-1 divide-y overflow-y-auto border-t px-5'>
        {visible.length === 0 && (
          <li className='text-muted-foreground py-6 text-center text-sm'>
            {agents.length ? 'No agents with this status.' : 'No agents yet.'}
          </li>
        )}
        {visible.map((agent) => (
          <li key={agent.agentId} className='flex items-center gap-3 py-3'>
            <span className='relative shrink-0'>
              <span className='bg-secondary text-primary grid size-9 place-items-center rounded-full text-xs font-semibold'>
                {initials(agent.name, shortId(agent.agentId, runId))}
              </span>
              <span
                className={cn(
                  'ring-card absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2',
                  TONES[AGENT_STATUS[agent.status ?? 'unknown'].tone].mark
                )}
                aria-hidden
              />
            </span>
            <div className='min-w-0 flex-1'>
              <p className='truncate text-sm font-medium'>
                {agent.name ?? 'Unnamed agent'}
              </p>
              <p className='text-muted-foreground text-xs tabular-nums'>
                {agent.statusAtMs !== null && clockMs !== null
                  ? `for ${formatDuration(clockMs - agent.statusAtMs)}`
                  : 'never reported'}
              </p>
            </div>
            <AgentStatusBadge status={agent.status} />
          </li>
        ))}
      </ul>
    </Panel>
  );
};

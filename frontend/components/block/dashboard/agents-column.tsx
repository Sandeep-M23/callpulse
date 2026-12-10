'use client';

import { useState } from 'react';
import { AgentStatus, AgentView } from '@/@types/api';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';
import {
  AGENT_STATUS,
  AGENT_STATUS_ORDER,
  AgentStatusBadge,
} from './status-badge';

const SIZE = 168;
const STROKE = 9;
const RING_GAP = 6;
const COLLAPSED_COUNT = 6;

/** One concentric arc per status, echoing the template's profile ring. */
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
              stroke={AGENT_STATUS[status].stroke}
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

interface AgentsColumnProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
}

/** Template right-hand profile column, as the agent board. */
export const AgentsColumn = ({ runId, agents, clockMs }: AgentsColumnProps) => {
  const [expanded, setExpanded] = useState(false);
  const counts = Object.fromEntries(
    AGENT_STATUS_ORDER.map((status) => [
      status,
      agents.filter((a) => a.status === status).length,
    ])
  ) as Record<AgentStatus, number>;
  const reporting = agents.filter((a) => a.status).length;
  const shown = expanded ? agents : agents.slice(0, COLLAPSED_COUNT);

  return (
    <section
      id='agents'
      aria-label='Agents'
      className='bg-card shadow-card flex min-w-0 scroll-mt-28 flex-col gap-6 rounded-[20px] px-6 py-8'
    >
      <h2 className='text-base font-medium'>Agents</h2>

      <div className='flex flex-col items-center gap-4 text-center'>
        <div className='relative' style={{ width: SIZE, height: SIZE }}>
          <StatusRings counts={counts} total={reporting} />
          <div className='absolute inset-0 grid place-items-center'>
            <div>
              <div className='text-3xl font-semibold tabular-nums'>
                {reporting}
              </div>
              <div className='text-muted-foreground text-[11px]'>reporting</div>
            </div>
          </div>
        </div>
        <div className='space-y-1'>
          <p className='font-medium'>
            {counts.available} available · {counts.on_call} on call
          </p>
          <p className='text-muted-foreground text-xs'>
            {agents.length - reporting
              ? `${agents.length - reporting} agent${agents.length - reporting === 1 ? '' : 's'} never reported a status`
              : 'Every agent has reported a status'}
          </p>
        </div>
      </div>

      <ul className='grid grid-cols-2 gap-x-4 gap-y-3 text-xs'>
        {AGENT_STATUS_ORDER.map((status) => (
          <li key={status} className='flex items-center justify-between gap-2'>
            <span className='text-subtle-foreground flex items-center gap-1.5'>
              <span
                className={cn('size-2 rounded-full', AGENT_STATUS[status].bg)}
                aria-hidden
              />
              {AGENT_STATUS[status].label}
            </span>
            <span className='font-semibold tabular-nums'>{counts[status]}</span>
          </li>
        ))}
      </ul>

      <div className='space-y-3'>
        <h3 className='text-base font-medium'>Agent board</h3>
        {agents.length === 0 ? (
          <p className='text-muted-foreground text-sm'>No agents yet.</p>
        ) : (
          <ul className='divide-border divide-y'>
            {shown.map((agent) => (
              <li
                key={agent.agentId}
                className='flex items-center gap-2.5 py-3'
              >
                <span className='relative shrink-0'>
                  <span className='bg-secondary text-primary grid size-8 place-items-center rounded-full text-[11px] font-semibold'>
                    {initials(agent.name, shortId(agent.agentId, runId))}
                  </span>
                  <span
                    className={cn(
                      'ring-card absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2',
                      AGENT_STATUS[agent.status ?? 'unknown'].bg
                    )}
                    aria-hidden
                  />
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-xs font-medium'>
                    {agent.name ?? 'Unnamed agent'}
                  </p>
                  <p className='text-muted-foreground text-[10px] tabular-nums'>
                    {agent.statusAtMs !== null && clockMs !== null
                      ? `for ${formatDuration(clockMs - agent.statusAtMs)}`
                      : 'never reported'}
                  </p>
                </div>
                <AgentStatusBadge status={agent.status} />
              </li>
            ))}
          </ul>
        )}
        {agents.length > COLLAPSED_COUNT && (
          <button
            type='button'
            onClick={() => setExpanded((value) => !value)}
            className='bg-primary/20 text-primary focus-visible:ring-ring w-full rounded-full py-2 text-xs font-medium outline-none focus-visible:ring-2'
          >
            {expanded ? 'Show fewer' : `See all ${agents.length}`}
          </button>
        )}
      </div>
    </section>
  );
};

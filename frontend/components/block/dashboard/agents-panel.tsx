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

const SIZE = 92;
const STROKE = 6;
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

/** Status summary on top, the full agent board scrolling below. */
export const AgentsPanel = ({
  runId,
  agents,
  clockMs,
  className,
}: AgentsPanelProps) => {
  const counts = Object.fromEntries(
    AGENT_STATUS_ORDER.map((status) => [
      status,
      agents.filter((a) => a.status === status).length,
    ])
  ) as Record<AgentStatus, number>;
  const reporting = agents.filter((a) => a.status).length;
  const silent = agents.length - reporting;

  return (
    <Panel
      title='Agents'
      meta={agents.length}
      className={className}
      contentClassName='flex flex-col gap-4'
      action={
        silent > 0 ? (
          <span className='text-muted-foreground text-[11px]'>
            {silent} no status
          </span>
        ) : undefined
      }
    >
      <div className='flex items-center gap-3'>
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
        <ul className='flex-1 space-y-1.5 text-xs'>
          {AGENT_STATUS_ORDER.map((status) => (
            <li
              key={status}
              className='flex items-center justify-between gap-2'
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

      <ul className='divide-border -mr-2 min-h-0 flex-1 divide-y overflow-y-auto border-t pr-2'>
        {agents.length === 0 && (
          <li className='text-muted-foreground py-3 text-sm'>No agents yet.</li>
        )}
        {agents.map((agent) => (
          <li key={agent.agentId} className='flex items-center gap-2.5 py-2.5'>
            <span className='relative shrink-0'>
              <span className='bg-secondary text-primary grid size-8 place-items-center rounded-full text-[11px] font-semibold'>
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
    </Panel>
  );
};

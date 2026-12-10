import { AgentView } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';
import {
  AGENT_STATUS,
  AGENT_STATUS_ORDER,
  AgentStatusBadge,
} from './status-badge';

interface AgentsPanelProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
}

const initials = (name: string | null, fallback: string) =>
  (name ?? fallback)
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const AgentsPanel = ({ runId, agents, clockMs }: AgentsPanelProps) => {
  const unknown = agents.filter((a) => !a.status).length;

  return (
    <Panel
      title='Agents'
      description={`${agents.length} in this run${unknown ? ` · ${unknown} without status` : ''}`}
      contentClassName='p-0'
    >
      <ul
        className='flex flex-wrap gap-x-4 gap-y-1 border-b px-5 py-3 text-xs'
        aria-label='Agents by status'
      >
        {AGENT_STATUS_ORDER.map((status) => (
          <li
            key={status}
            className='text-muted-foreground flex items-center gap-1.5'
          >
            <span
              className={cn('size-1.5 rounded-full', AGENT_STATUS[status].dot)}
              aria-hidden
            />
            {AGENT_STATUS[status].label}
            <span className='text-foreground font-medium tabular-nums'>
              {agents.filter((a) => a.status === status).length}
            </span>
          </li>
        ))}
      </ul>
      {agents.length === 0 ? (
        <p className='text-muted-foreground p-5 text-center text-sm'>
          No agents yet.
        </p>
      ) : (
        <ul className='max-h-[360px] divide-y overflow-y-auto'>
          {agents.map((agent) => (
            <li
              key={agent.agentId}
              className='flex items-center gap-3 px-5 py-2.5'
            >
              <span className='relative shrink-0'>
                <span className='bg-muted text-muted-foreground grid size-8 place-items-center rounded-full text-xs font-medium'>
                  {initials(agent.name, shortId(agent.agentId, runId))}
                </span>
                <span
                  className={cn(
                    'ring-card absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2',
                    AGENT_STATUS[agent.status ?? 'unknown'].dot
                  )}
                  aria-hidden
                />
              </span>
              <div className='min-w-0 flex-1'>
                <div className='truncate text-sm font-medium'>
                  {agent.name ?? 'Unnamed agent'}
                </div>
                <div className='text-muted-foreground font-mono text-xs'>
                  {shortId(agent.agentId, runId)}
                </div>
              </div>
              <div className='flex flex-col items-end gap-1'>
                <AgentStatusBadge status={agent.status} />
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {agent.statusAtMs !== null && clockMs !== null
                    ? `for ${formatDuration(clockMs - agent.statusAtMs)}`
                    : 'never reported'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

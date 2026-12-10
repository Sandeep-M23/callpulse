import { AgentView } from '@/@types/api';
import { BandedColumn, BandedTable } from '@/components/shared/banded-table';
import { Panel } from '@/components/shared/panel';
import { cn } from '@/lib/utils';
import { formatClock, formatDuration, shortId } from '@/utils/helpers/format';
import { AGENT_STATUS, AgentStatusBadge } from './status-badge';

const initials = (name: string | null, fallback: string) =>
  (name ?? fallback)
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

interface AgentsTableProps {
  runId: string;
  agents: AgentView[];
  clockMs: number | null;
}

export const AgentsTable = ({ runId, agents, clockMs }: AgentsTableProps) => {
  const columns: BandedColumn<AgentView>[] = [
    {
      key: 'agent',
      header: 'Agent',
      cell: (agent) => (
        <span className='flex items-center gap-2.5'>
          <span className='relative'>
            <span className='bg-surface-track text-subtle-foreground grid size-8 place-items-center rounded-full text-[11px] font-medium'>
              {initials(agent.name, shortId(agent.agentId, runId))}
            </span>
            <span
              className={cn(
                'ring-card absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2',
                AGENT_STATUS[agent.status ?? 'unknown'].bg
              )}
              aria-hidden
            />
          </span>
          {agent.name ?? 'Unnamed agent'}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'ID',
      hideBelow: 'sm',
      cell: (agent) => shortId(agent.agentId, runId),
      className: 'text-subtle-foreground',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (agent) => <AgentStatusBadge status={agent.status} />,
    },
    {
      key: 'since',
      header: 'Since',
      hideBelow: 'md',
      cell: (agent) =>
        agent.statusAtMs !== null ? formatClock(agent.statusAtMs) : '–',
      className: 'text-subtle-foreground tabular-nums',
    },
    {
      key: 'for',
      header: 'In status for',
      align: 'right',
      cell: (agent) =>
        agent.statusAtMs !== null && clockMs !== null
          ? formatDuration(clockMs - agent.statusAtMs)
          : 'never reported',
      className: 'tabular-nums',
    },
  ];

  return (
    <Panel title='Agents' description={`${agents.length} agents in this run`}>
      {agents.length === 0 ? (
        <p className='text-muted-foreground grid min-h-40 place-items-center text-sm'>
          No agents yet.
        </p>
      ) : (
        <div className='max-h-[460px] overflow-y-auto'>
          <BandedTable
            label='Agents'
            columns={columns}
            rows={agents}
            rowKey={(a) => a.agentId}
          />
        </div>
      )}
    </Panel>
  );
};

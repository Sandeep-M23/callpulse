import { AgentRowProps } from '@/@types/components/block/dashboard.types';
import { cn } from 'cn';
import { AGENT_STATUS } from '@/utils/constants/agents';
import { ROW_ENTER } from '@/utils/constants/motion';
import { TONES } from '@/utils/constants/tones';
import { formatDuration, initials, shortId } from '@/utils/helpers/format';
import { IndicatorBadge } from '@/components/block/dashboard/widgets/badges/indicatorBadge';

// One agent: initials with a status dot, name, time in status and status badge.
export const AgentRow = ({ agent, runId, clockMs }: AgentRowProps) => (
  <li className={cn('flex items-center gap-3 py-3', ROW_ENTER)}>
    <span className='relative shrink-0'>
      <span className='bg-secondary text-primary grid size-9 place-items-center rounded-full text-xs font-semibold'>
        {initials(agent.name ?? shortId(agent.agentId, runId))}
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
          ? `In this status for ${formatDuration(clockMs - agent.statusAtMs)}`
          : 'No status reported yet'}
      </p>
    </div>
    <IndicatorBadge indicator={AGENT_STATUS[agent.status ?? 'unknown']} />
  </li>
);

import { AgentStatus, RecentOutcome } from '@/@types/api';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const AGENT_STYLES: Record<
  AgentStatus | 'unknown',
  { label: string; className: string }
> = {
  available: {
    label: 'Available',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
  on_call: {
    label: 'On call',
    className: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  },
  break: {
    label: 'Break',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  offline: {
    label: 'Offline',
    className: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400',
  },
  unknown: {
    label: 'Unknown',
    className:
      'border-dashed border-border bg-transparent text-muted-foreground',
  },
};

const OUTCOME_STYLES: Record<
  RecentOutcome,
  { label: string; className: string }
> = {
  completed: {
    label: 'Completed',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
  abandoned: {
    label: 'Abandoned',
    className: 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
  },
  in_progress: {
    label: 'In progress',
    className: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  },
  anomaly: {
    label: 'Ended, never answered',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
};

export const AGENT_STATUS_ORDER: AgentStatus[] = [
  'available',
  'on_call',
  'break',
  'offline',
];
export const agentStatusLabel = (status: AgentStatus) =>
  AGENT_STYLES[status].label;
export const agentStatusDotClass: Record<AgentStatus, string> = {
  available: 'bg-emerald-500',
  on_call: 'bg-sky-500',
  break: 'bg-amber-500',
  offline: 'bg-zinc-400',
};

export const AgentStatusBadge = ({
  status,
}: {
  status: AgentStatus | null;
}) => {
  const style = AGENT_STYLES[status ?? 'unknown'];
  return (
    <Badge
      variant='outline'
      className={cn('border-transparent', style.className)}
    >
      {style.label}
    </Badge>
  );
};

export const OutcomeBadge = ({ outcome }: { outcome: RecentOutcome }) => {
  const style = OUTCOME_STYLES[outcome];
  return (
    <Badge
      variant='outline'
      className={cn('border-transparent', style.className)}
    >
      {style.label}
    </Badge>
  );
};

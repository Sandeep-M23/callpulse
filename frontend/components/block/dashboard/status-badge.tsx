import {
  CircleCheck,
  CircleDashed,
  Coffee,
  PhoneCall,
  PhoneMissed,
  PowerOff,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';
import { AgentStatus, RecentOutcome } from '@/@types/api';
import { cn } from '@/lib/utils';

interface Indicator {
  label: string;
  /** Background utility for the dot / mark (the colour carries meaning). */
  dot: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Text always stays in text colours; a coloured dot plus icon and label
// carries the state, so nothing depends on colour alone.
export const AGENT_STATUS: Record<AgentStatus | 'unknown', Indicator> = {
  available: { label: 'Available', dot: 'bg-status-good', icon: UserCheck },
  on_call: { label: 'On call', dot: 'bg-series-in-progress', icon: PhoneCall },
  break: { label: 'On break', dot: 'bg-status-warning', icon: Coffee },
  offline: { label: 'Offline', dot: 'bg-status-neutral', icon: PowerOff },
  unknown: {
    label: 'No status',
    dot: 'bg-transparent ring-1 ring-status-neutral ring-inset',
    icon: CircleDashed,
  },
};

export const OUTCOME: Record<RecentOutcome, Indicator> = {
  completed: { label: 'Completed', dot: 'bg-status-good', icon: CircleCheck },
  in_progress: {
    label: 'In progress',
    dot: 'bg-series-in-progress',
    icon: PhoneCall,
  },
  abandoned: {
    label: 'Abandoned',
    dot: 'bg-status-critical',
    icon: PhoneMissed,
  },
  anomaly: {
    label: 'Ended unanswered',
    dot: 'bg-status-warning',
    icon: TriangleAlert,
  },
};

export const AGENT_STATUS_ORDER: AgentStatus[] = [
  'available',
  'on_call',
  'break',
  'offline',
];

const Pill = ({
  indicator,
  className,
}: {
  indicator: Indicator;
  className?: string;
}) => {
  const Icon = indicator.icon;
  return (
    <span
      className={cn(
        'bg-surface-subtle text-foreground inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className
      )}
    >
      <span
        className={cn('size-1.5 shrink-0 rounded-full', indicator.dot)}
        aria-hidden
      />
      <Icon className='text-muted-foreground size-3' aria-hidden />
      {indicator.label}
    </span>
  );
};

export const AgentStatusBadge = ({
  status,
}: {
  status: AgentStatus | null;
}) => (
  <Pill
    indicator={AGENT_STATUS[status ?? 'unknown']}
    className={cn(!status && 'border-dashed')}
  />
);

export const OutcomeBadge = ({ outcome }: { outcome: RecentOutcome }) => (
  <Pill indicator={OUTCOME[outcome]} />
);

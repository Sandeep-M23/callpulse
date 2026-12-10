import {
  CircleCheck,
  CircleDashed,
  CircleMinus,
  CirclePause,
  CircleX,
  PhoneCall,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';
import { AgentStatus, RecentOutcome } from '@/@types/api';
import { cn } from '@/lib/utils';

interface Indicator {
  label: string;
  /** Colour utilities for the icon and for marks (dots, rings, bars). */
  text: string;
  bg: string;
  stroke: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Template status style: coloured icon + white label. The label always
// carries the meaning, so nothing depends on colour alone.
export const AGENT_STATUS: Record<AgentStatus | 'unknown', Indicator> = {
  available: {
    label: 'Available',
    text: 'text-status-good',
    bg: 'bg-status-good',
    stroke: 'var(--status-good)',
    icon: UserCheck,
  },
  on_call: {
    label: 'On call',
    text: 'text-series-in-progress',
    bg: 'bg-series-in-progress',
    stroke: 'var(--series-in-progress)',
    icon: PhoneCall,
  },
  break: {
    label: 'On break',
    text: 'text-status-warning',
    bg: 'bg-status-warning',
    stroke: 'var(--status-warning)',
    icon: CirclePause,
  },
  offline: {
    label: 'Offline',
    text: 'text-status-neutral',
    bg: 'bg-status-neutral',
    stroke: 'var(--status-neutral)',
    icon: CircleMinus,
  },
  unknown: {
    label: 'No status',
    text: 'text-muted-foreground',
    bg: 'bg-surface-track',
    stroke: 'var(--surface-track)',
    icon: CircleDashed,
  },
};

export const OUTCOME: Record<RecentOutcome, Indicator> = {
  completed: {
    label: 'Completed',
    text: 'text-status-good',
    bg: 'bg-status-good',
    stroke: 'var(--status-good)',
    icon: CircleCheck,
  },
  in_progress: {
    label: 'In progress',
    text: 'text-series-in-progress',
    bg: 'bg-series-in-progress',
    stroke: 'var(--series-in-progress)',
    icon: PhoneCall,
  },
  abandoned: {
    label: 'Abandoned',
    text: 'text-status-critical',
    bg: 'bg-status-critical',
    stroke: 'var(--status-critical)',
    icon: CircleX,
  },
  anomaly: {
    label: 'Ended unanswered',
    text: 'text-status-warning',
    bg: 'bg-status-warning',
    stroke: 'var(--status-warning)',
    icon: TriangleAlert,
  },
};

export const AGENT_STATUS_ORDER: AgentStatus[] = [
  'available',
  'on_call',
  'break',
  'offline',
];

const StatusLabel = ({ indicator }: { indicator: Indicator }) => {
  const Icon = indicator.icon;
  return (
    <span className='text-foreground inline-flex items-center gap-1 text-xs whitespace-nowrap'>
      <Icon className={cn('size-3.5', indicator.text)} aria-hidden />
      {indicator.label}
    </span>
  );
};

export const AgentStatusBadge = ({
  status,
}: {
  status: AgentStatus | null;
}) => <StatusLabel indicator={AGENT_STATUS[status ?? 'unknown']} />;

export const OutcomeBadge = ({ outcome }: { outcome: RecentOutcome }) => (
  <StatusLabel indicator={OUTCOME[outcome]} />
);

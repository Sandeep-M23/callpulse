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
import { PillTone, TrendPill } from '@/components/shared/trend-pill';

interface Indicator {
  label: string;
  tone: PillTone;
  /** Mark colour for dots, rings and bars. */
  bg: string;
  stroke: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Always icon + word inside the tag, so state never relies on colour alone.
export const AGENT_STATUS: Record<AgentStatus | 'unknown', Indicator> = {
  available: {
    label: 'Available',
    tone: 'good',
    bg: 'bg-status-good',
    stroke: 'var(--status-good)',
    icon: UserCheck,
  },
  on_call: {
    label: 'On call',
    tone: 'accent',
    bg: 'bg-series-in-progress',
    stroke: 'var(--series-in-progress)',
    icon: PhoneCall,
  },
  break: {
    label: 'On break',
    tone: 'warning',
    bg: 'bg-status-warning',
    stroke: 'var(--status-warning)',
    icon: CirclePause,
  },
  offline: {
    label: 'Offline',
    tone: 'neutral',
    bg: 'bg-status-neutral',
    stroke: 'var(--status-neutral)',
    icon: CircleMinus,
  },
  unknown: {
    label: 'No status',
    tone: 'neutral',
    bg: 'bg-surface-track',
    stroke: 'var(--surface-track)',
    icon: CircleDashed,
  },
};

export const OUTCOME: Record<RecentOutcome, Indicator> = {
  completed: {
    label: 'Completed',
    tone: 'good',
    bg: 'bg-status-good',
    stroke: 'var(--status-good)',
    icon: CircleCheck,
  },
  in_progress: {
    label: 'In progress',
    tone: 'accent',
    bg: 'bg-series-in-progress',
    stroke: 'var(--series-in-progress)',
    icon: PhoneCall,
  },
  abandoned: {
    label: 'Abandoned',
    tone: 'critical',
    bg: 'bg-status-critical',
    stroke: 'var(--status-critical)',
    icon: CircleX,
  },
  anomaly: {
    label: 'Unanswered',
    tone: 'warning',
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

export const AgentStatusBadge = ({
  status,
}: {
  status: AgentStatus | null;
}) => {
  const indicator = AGENT_STATUS[status ?? 'unknown'];
  return (
    <TrendPill tone={indicator.tone} icon={indicator.icon}>
      {indicator.label}
    </TrendPill>
  );
};

export const OutcomeBadge = ({ outcome }: { outcome: RecentOutcome }) => {
  const indicator = OUTCOME[outcome];
  return (
    <TrendPill tone={indicator.tone} icon={indicator.icon}>
      {indicator.label}
    </TrendPill>
  );
};

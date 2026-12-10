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
import { Tone } from '@/components/shared/tones';
import { TrendPill } from '@/components/shared/trend-pill';

interface Indicator {
  label: string;
  tone: Tone;
  icon: React.ComponentType<{ className?: string }>;
}

// Tones come from the shared concept map, so "on call" and "in progress"
// share purple, "available" and "completed" share green, and so on.
export const AGENT_STATUS: Record<AgentStatus | 'unknown', Indicator> = {
  available: { label: 'Available', tone: 'good', icon: UserCheck },
  on_call: { label: 'On call', tone: 'progress', icon: PhoneCall },
  break: { label: 'On break', tone: 'warning', icon: CirclePause },
  offline: { label: 'Offline', tone: 'neutral', icon: CircleMinus },
  unknown: { label: 'No status', tone: 'neutral', icon: CircleDashed },
};

export const OUTCOME: Record<RecentOutcome, Indicator> = {
  completed: { label: 'Completed', tone: 'good', icon: CircleCheck },
  in_progress: { label: 'In progress', tone: 'progress', icon: PhoneCall },
  abandoned: { label: 'Abandoned', tone: 'critical', icon: CircleX },
  anomaly: { label: 'Unanswered', tone: 'warning', icon: TriangleAlert },
};

export const AGENT_STATUS_ORDER: AgentStatus[] = [
  'available',
  'on_call',
  'break',
  'offline',
];

const Badge = ({ indicator }: { indicator: Indicator }) => (
  <TrendPill tone={indicator.tone} icon={indicator.icon}>
    {indicator.label}
  </TrendPill>
);

export const AgentStatusBadge = ({
  status,
}: {
  status: AgentStatus | null;
}) => <Badge indicator={AGENT_STATUS[status ?? 'unknown']} />;

export const OutcomeBadge = ({ outcome }: { outcome: RecentOutcome }) => (
  <Badge indicator={OUTCOME[outcome]} />
);

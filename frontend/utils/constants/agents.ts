import { AgentStatus } from '@/@types/api/runs.types';
import { Indicator } from '@/@types/components/block/dashboard.types';
import { InfoItem } from '@/@types/components/shared.types';
import {
  CircleDashed,
  CircleMinus,
  CirclePause,
  PhoneCall,
  UserCheck,
} from 'lucide-react';

// Label, tone and icon for each agent status.
export const AGENT_STATUS: Record<AgentStatus | 'unknown', Indicator> = {
  available: { label: 'Available', tone: 'good', icon: UserCheck },
  on_call: { label: 'On call', tone: 'progress', icon: PhoneCall },
  break: { label: 'On break', tone: 'warning', icon: CirclePause },
  offline: { label: 'Offline', tone: 'neutral', icon: CircleMinus },
  unknown: { label: 'No status', tone: 'neutral', icon: CircleDashed },
};

// Order agent statuses appear in counts and rings.
export const AGENT_STATUS_ORDER: AgentStatus[] = [
  'available',
  'on_call',
  'break',
  'offline',
];

// Legend entries explaining each agent status.
export const AGENT_STATUS_LEGEND: InfoItem[] = [
  {
    term: 'Available',
    text: 'Signed in and free to take a call.',
    tone: 'good',
  },
  { term: 'On call', text: 'Talking to a caller.', tone: 'progress' },
  {
    term: 'On break',
    text: 'Signed in but not taking calls.',
    tone: 'warning',
  },
  { term: 'Offline', text: 'Signed out.', tone: 'neutral' },
];

// Outer size of the agent status rings, in px; leaves a ~54px centre for the total.
export const RING_SIZE = 120;

// Stroke width of each agent status ring, in px.
export const RING_STROKE = 6;

// Gap between nested agent status rings, in px.
export const RING_GAP = 3;

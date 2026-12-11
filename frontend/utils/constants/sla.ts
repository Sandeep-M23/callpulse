import { SlaState, SlaTag } from '@/@types/components/block/dashboard.types';
import { CircleCheck, CircleHelp, TriangleAlert } from 'lucide-react';

// A call must be answered within this time to count toward service level.
export const SLA_MS = 20_000;

// Service level targets the user can pick, in percent.
export const SLA_TARGET_OPTIONS = [60, 70, 80, 90, 95];

// Resolved calls needed before service level is judged.
export const SLA_MIN_RESOLVED_CALLS = 5;

// Tone, text and icon for each service level state.
export const SLA_TAG: Record<SlaState, SlaTag> = {
  on_target: { tone: 'good', text: 'On target', icon: CircleCheck },
  below_target: { tone: 'critical', text: 'Below target', icon: TriangleAlert },
  insufficient: {
    tone: 'neutral',
    text: 'Too few calls yet',
    icon: CircleHelp,
  },
};

import { RecentOutcome } from '@/@types/api/runs.types';
import { Indicator } from '@/@types/components/block/dashboard.types';
import { InfoItem } from '@/@types/components/shared.types';
import { CircleCheck, CircleX, PhoneCall, TriangleAlert } from 'lucide-react';

// Order of the outcome filter chips on recent calls.
export const OUTCOME_FILTER_ORDER: RecentOutcome[] = [
  'completed',
  'in_progress',
  'abandoned',
  'anomaly',
];

// Legend entries explaining each call outcome.
export const OUTCOME_LEGEND: InfoItem[] = [
  { term: 'Completed', text: 'Answered and finished.', tone: 'good' },
  {
    term: 'In progress',
    text: 'Answered and still talking.',
    tone: 'progress',
  },
  {
    term: 'Abandoned',
    text: 'The caller hung up before an answer.',
    tone: 'critical',
  },
  {
    term: 'Ended unanswered',
    text: 'Ended without an answer for another reason.',
    tone: 'warning',
  },
];

// Label, tone and icon for each call outcome.
export const OUTCOME: Record<RecentOutcome, Indicator> = {
  completed: { label: 'Completed', tone: 'good', icon: CircleCheck },
  in_progress: { label: 'In progress', tone: 'progress', icon: PhoneCall },
  abandoned: { label: 'Abandoned', tone: 'critical', icon: CircleX },
  anomaly: { label: 'Ended unanswered', tone: 'warning', icon: TriangleAlert },
};

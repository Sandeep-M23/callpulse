import { InfoItem } from '@/@types/components/shared.types';

// Queue filter value that shows every queue.
export const ALL_QUEUES = 'all';

// Queue name for calls without a queue.
export const NO_QUEUE = 'none';

// Legend entries explaining the waiting queue list.
export const QUEUE_LEGEND: InfoItem[] = [
  {
    term: 'Wait bar',
    text: 'Fills as the wait approaches the 20 second target.',
    tone: 'waiting',
  },
  {
    term: 'Red',
    text: 'The caller has waited longer than 20 seconds.',
    tone: 'critical',
  },
  {
    term: 'Ringing',
    text: 'The call is being offered to the named agent.',
    tone: 'progress',
  },
];

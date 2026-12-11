import { Tone, ToneClasses } from '@/@types/components/shared.types';

// Tailwind classes and stroke colour for each tone.
export const TONES: Record<Tone, ToneClasses> = {
  waiting: {
    chip: 'bg-series-waiting/15 text-series-waiting-text',
    mark: 'bg-series-waiting',
    text: 'text-series-waiting-text',
    stroke: 'var(--series-waiting)',
  },
  progress: {
    chip: 'bg-primary/15 text-primary-text',
    mark: 'bg-series-in-progress',
    text: 'text-primary-text',
    stroke: 'var(--series-in-progress)',
  },
  good: {
    chip: 'bg-status-good/15 text-status-good-text',
    mark: 'bg-status-good',
    text: 'text-status-good-text',
    stroke: 'var(--status-good)',
  },
  critical: {
    chip: 'bg-status-critical/12 text-status-critical-text',
    mark: 'bg-status-critical',
    text: 'text-status-critical-text',
    stroke: 'var(--status-critical)',
  },
  warning: {
    chip: 'bg-status-warning/20 text-status-warning-text',
    mark: 'bg-status-warning',
    text: 'text-status-warning-text',
    stroke: 'var(--status-warning)',
  },
  neutral: {
    chip: 'bg-muted text-status-neutral-text',
    mark: 'bg-status-neutral',
    text: 'text-status-neutral-text',
    stroke: 'var(--status-neutral)',
  },
};

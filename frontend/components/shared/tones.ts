/**
 * One colour per concept, used by every component (tags, icon chips, dots,
 * bars, rings, chart lines), so a colour always means the same thing:
 *   waiting → orange · in progress / on call → purple · good → green
 *   abandoned / breach → red · break → amber · offline / unknown → grey
 */
export type Tone =
  'waiting' | 'progress' | 'good' | 'critical' | 'warning' | 'neutral';

interface ToneClasses {
  /** Tinted chip: tags and icon circles. */
  chip: string;
  /** Solid mark: dots, bars, segments. */
  mark: string;
  /** Text in the tone, for numbers that need emphasis. */
  text: string;
  /** SVG stroke / fill value. */
  stroke: string;
}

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

import { cn } from '@/lib/utils';

export type PillTone = 'good' | 'critical' | 'warning' | 'neutral' | 'accent';

// Tinted background, darker same-hue text: the template's tag style, with
// text tones chosen to stay readable at this size.
const TONES: Record<PillTone, string> = {
  good: 'bg-status-good/15 text-status-good-text',
  critical: 'bg-status-critical/12 text-status-critical-text',
  warning: 'bg-status-warning/20 text-status-warning-text',
  neutral: 'bg-muted text-status-neutral-text',
  accent: 'bg-primary/15 text-primary-text',
};

interface TrendPillProps {
  tone: PillTone;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}

/** The template's small uppercase tag ("FRONTEND", "SHOW DETAILS"). */
export const TrendPill = ({
  tone,
  icon: Icon,
  children,
  className,
}: TrendPillProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] leading-none font-medium tracking-wide whitespace-nowrap uppercase',
      TONES[tone],
      className
    )}
  >
    {Icon && <Icon className='size-3' aria-hidden />}
    {children}
  </span>
);

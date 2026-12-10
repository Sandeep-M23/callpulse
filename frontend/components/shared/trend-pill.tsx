import { cn } from '@/lib/utils';

export type PillTone = 'good' | 'critical' | 'neutral' | 'accent';

const TONES: Record<PillTone, string> = {
  good: 'bg-status-good/10 text-status-good',
  critical: 'bg-status-critical/20 text-status-critical',
  neutral: 'bg-surface-raised text-subtle-foreground',
  accent: 'bg-primary/15 text-primary-text',
};

interface TrendPillProps {
  tone: PillTone;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}

/** The template's small tinted pill beside a big number. */
export const TrendPill = ({
  tone,
  icon: Icon,
  children,
  className,
}: TrendPillProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] leading-tight font-medium whitespace-nowrap',
      TONES[tone],
      className
    )}
  >
    {Icon && <Icon className='size-2.5' aria-hidden />}
    {children}
  </span>
);

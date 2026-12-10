import { cn } from '@/lib/utils';
import { Tone, TONES } from './tones';

interface TrendPillProps {
  tone: Tone;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}

/** Small uppercase tag in a concept's tone (tinted chip, darker text). */
export const TrendPill = ({
  tone,
  icon: Icon,
  children,
  className,
}: TrendPillProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] leading-none font-medium tracking-wide whitespace-nowrap uppercase',
      TONES[tone].chip,
      className
    )}
  >
    {Icon && <Icon className='size-3' aria-hidden />}
    {children}
  </span>
);

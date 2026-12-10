import { cn } from '@/lib/utils';
import { Tone, TONES } from './tones';

interface PopoverRowProps {
  icon: React.ComponentType<{ className?: string }>;
  tone: Tone;
  label: React.ReactNode;
  hint?: React.ReactNode;
  /** Right side: a value or a control. */
  children: React.ReactNode;
}

/** A popover line: tone-coloured icon chip, label (and hint), value or control. */
export const PopoverRow = ({
  icon: Icon,
  tone,
  label,
  hint,
  children,
}: PopoverRowProps) => (
  <div className='flex items-center gap-3'>
    <span
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-[9px]',
        TONES[tone].chip
      )}
    >
      <Icon className='size-4' aria-hidden />
    </span>
    <div className='min-w-0 flex-1'>
      <div className='text-sm font-medium'>{label}</div>
      {hint && <div className='text-muted-foreground text-xs'>{hint}</div>}
    </div>
    {children}
  </div>
);

/** Popover heading with an optional status tag on the right. */
export const PopoverHeading = ({
  title,
  aside,
}: {
  title: string;
  aside?: React.ReactNode;
}) => (
  <div className='-mx-4 -mt-4 mb-1 flex items-center justify-between gap-3 border-b px-4 py-3'>
    <h2 className='text-sm font-semibold'>{title}</h2>
    {aside}
  </div>
);

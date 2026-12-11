import { PopoverRowProps } from '@/@types/components/shared.types';
import { cn } from 'cn';
import { TONES } from '@/utils/constants/tones';

// Popover line: toned icon chip, label and hint, then a value or control.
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

// Popover heading with an optional status tag.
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

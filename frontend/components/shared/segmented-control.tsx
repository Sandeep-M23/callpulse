'use client';

import { cn } from '@/lib/utils';

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Template pill group (Year / Month / Week / Day), as an accessible radio group. */
export const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) => (
  <div
    role='radiogroup'
    aria-label={label}
    className='bg-surface-raised inline-flex items-center rounded-full p-1 shadow-[0_1px_3px_#0508114d]'
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type='button'
          role='radio'
          aria-checked={active}
          onClick={() => onChange(option.value)}
          className={cn(
            'focus-visible:ring-ring rounded-full px-3 py-1.5 text-xs transition-colors outline-none focus-visible:ring-2',
            active
              ? 'bg-primary text-primary-foreground font-medium'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

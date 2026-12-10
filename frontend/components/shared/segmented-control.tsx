'use client';

import { cn } from '@/lib/utils';

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Pill group as an accessible radio group; active pill in brand purple. */
export const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) => (
  <div
    role='radiogroup'
    aria-label={label}
    className='bg-surface-raised inline-flex items-center rounded-full p-1'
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
            'focus-visible:ring-ring rounded-full px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2',
            active
              ? 'bg-primary text-primary-foreground'
              : 'text-subtle-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

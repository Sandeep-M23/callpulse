'use client';

import { SegmentedControlProps } from '@/@types/components/shared.types';
import { cn } from 'cn';

// Pill group that works as an accessible radio group.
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

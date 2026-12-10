'use client';

import { cn } from '@/lib/utils';

interface FilterChipsProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
  className?: string;
}

/** Filter as a radio group of chips; each chip can show how many rows it matches. */
export const FilterChips = <T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: FilterChipsProps<T>) => (
  <div
    role='radiogroup'
    aria-label={label}
    className={cn('flex flex-wrap items-center gap-1.5', className)}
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
            'focus-visible:ring-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2',
            active
              ? 'border-primary/30 bg-secondary text-primary'
              : 'text-subtle-foreground hover:text-foreground border-border bg-card'
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span
              className={cn(
                'tabular-nums',
                active ? 'text-primary/80' : 'text-muted-foreground'
              )}
            >
              {option.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

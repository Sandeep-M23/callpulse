'use client';

import { SlidersHorizontal } from 'lucide-react';
import { FilterSelectProps } from '@/@types/components/shared.types';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from 'cn';
import { TONES } from '@/utils/constants/tones';

// Card header filter showing the current choice; the menu lists each option with its count.
export const FilterSelect = <T extends string>({
  label,
  caption,
  value,
  options,
  onChange,
  icon: Icon = SlidersHorizontal,
  defaultValue,
}: FilterSelectProps<T>) => {
  const selected = options.find((option) => option.value === value);
  const active = defaultValue !== undefined && value !== defaultValue;

  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          'bg-muted hover:bg-secondary/70 data-[state=open]:bg-secondary focus-visible:border-primary/40 h-9 gap-2 rounded-[10px] border-transparent py-1 pr-2.5 pl-1 text-xs shadow-none transition-colors focus-visible:ring-0',
          active && 'bg-secondary border-primary/20'
        )}
      >
        <span
          className={cn(
            'grid size-7 shrink-0 place-items-center rounded-[8px] transition-colors',
            active
              ? 'bg-brand text-white shadow-sm'
              : 'bg-card text-primary shadow-[0_1px_2px_#1018281a]'
          )}
        >
          <Icon className='size-3.5 text-current' aria-hidden />
        </span>
        <span className='text-muted-foreground hidden sm:inline'>
          {caption}
        </span>
        <SelectValue>
          <span
            className={cn(
              'font-semibold',
              active ? 'text-primary-text' : 'text-foreground'
            )}
          >
            {selected?.label}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        position='popper'
        align='end'
        sideOffset={6}
        className='shadow-card min-w-52 rounded-[14px] p-1'
      >
        <SelectGroup>
          <SelectLabel className='text-label-foreground px-2 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide uppercase'>
            {label}
          </SelectLabel>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className='data-[state=checked]:bg-secondary data-[state=checked]:text-primary-text rounded-[9px] py-2 pr-8 text-xs'
            >
              <span className='flex w-full items-center gap-2.5'>
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    option.tone ? TONES[option.tone].mark : 'bg-border'
                  )}
                  aria-hidden
                />
                <span className='flex-1 font-medium'>{option.label}</span>
                {option.count !== undefined && (
                  <span className='bg-card text-muted-foreground ml-4 rounded-full border px-1.5 text-[10px] font-semibold tabular-nums'>
                    {option.count}
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};

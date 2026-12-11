'use client';

import { InfoTipProps } from '@/@types/components/shared.types';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from 'cn';
import { Info, Lightbulb } from 'lucide-react';
import { TONES } from '@/utils/constants/tones';

// Small "i" button that opens a card explaining a number or panel.
export const InfoTip = ({ content, className }: InfoTipProps) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type='button'
        aria-label={`What is ${content.title.toLowerCase()}?`}
        className={cn(
          'bg-primary/10 text-primary inline-grid size-[16px] shrink-0 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2',
          className
        )}
      >
        <span className='font-serif text-[9px] leading-none font-bold italic'>
          i
        </span>
      </button>
    </PopoverTrigger>
    <PopoverContent
      align='start'
      sideOffset={8}
      onOpenAutoFocus={(e) => e.preventDefault()}
      className='w-80 overflow-hidden rounded-[14px] p-0'
    >
      <div className='flex gap-3 p-4'>
        <span className='bg-primary/12 text-primary grid size-8 shrink-0 place-items-center rounded-full'>
          <Info className='size-4' aria-hidden />
        </span>
        <div className='min-w-0 space-y-1'>
          <p className='text-sm font-semibold'>{content.title}</p>
          <p className='text-subtle-foreground text-xs leading-relaxed'>
            {content.summary}
          </p>
        </div>
      </div>

      {content.items && (
        <dl className='space-y-2.5 border-t px-4 py-3.5'>
          {content.items.map((item) => (
            <div key={item.term} className='flex gap-2.5 text-xs'>
              <span
                className={cn(
                  'mt-1 size-2 shrink-0 rounded-full',
                  item.tone ? TONES[item.tone].mark : 'bg-border'
                )}
                aria-hidden
              />
              <div className='min-w-0'>
                <dt className='font-medium'>{item.term}</dt>
                <dd className='text-muted-foreground leading-relaxed'>
                  {item.text}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      )}

      {content.note && (
        <p className='bg-secondary text-primary-text flex gap-2 px-4 py-3 text-xs leading-relaxed'>
          <Lightbulb className='mt-0.5 size-3.5 shrink-0' aria-hidden />
          <span>{content.note}</span>
        </p>
      )}
    </PopoverContent>
  </Popover>
);

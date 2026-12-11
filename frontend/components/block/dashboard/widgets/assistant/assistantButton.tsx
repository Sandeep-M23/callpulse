'use client';

import { AssistantButtonProps } from '@/@types/components/block/dashboard.types';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Sparkles } from 'lucide-react';
import { AssistantPanel } from './assistantPanel';

// "Ask AI" button that opens the run assistant in a side panel; the conversation resets when the run changes.
export const AssistantButton = ({ runId }: AssistantButtonProps) => {
  if (!runId) return null;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type='button'
          className='bg-card shadow-card text-primary-text hover:border-primary/40 flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-2'
        >
          <Sparkles className='size-4' aria-hidden />
          <span className='hidden sm:inline'>Ask AI</span>
        </button>
      </SheetTrigger>
      <SheetContent>
        <div className='flex items-center gap-3 border-b px-5 py-4 pr-12'>
          <span className='bg-brand grid size-9 shrink-0 place-items-center rounded-full text-white'>
            <Sparkles className='size-4' aria-hidden />
          </span>
          <div className='min-w-0'>
            <SheetTitle>Run assistant</SheetTitle>
            <SheetDescription className='truncate'>
              Answers from this run&apos;s calls, agents and webhook logs
            </SheetDescription>
          </div>
        </div>
        <AssistantPanel key={runId} runId={runId} />
      </SheetContent>
    </Sheet>
  );
};

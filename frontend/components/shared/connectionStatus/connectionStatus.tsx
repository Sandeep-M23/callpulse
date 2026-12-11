'use client';

import { ConnectionStatusProps } from '@/@types/components/shared.types';
import { useNow } from '@/hooks/useNow';
import { cn } from 'cn';
import { CONNECTION_STATES } from '@/utils/constants/connection';
import { formatDuration, formatElapsed } from '@/utils/helpers/format';
import { Clock } from 'lucide-react';

// Live connection pill with last update and run time.
export const ConnectionStatus = ({
  state,
  lastUpdateAt,
  clockMs,
  startMs,
  className,
}: ConnectionStatusProps) => {
  const now = useNow();

  const { label, hint, segment, dot, ping } = CONNECTION_STATES[state];
  const since = now && lastUpdateAt ? now - lastUpdateAt : null;

  return (
    <div
      role='status'
      aria-live='polite'
      className={cn(
        'bg-card inline-flex h-10 items-stretch overflow-hidden rounded-full border text-xs',
        className
      )}
    >
      <span
        title={hint}
        className={cn(
          'flex items-center gap-2 px-3 font-semibold tracking-wide uppercase transition-colors duration-300',
          segment
        )}
      >
        <span className='relative flex size-2' aria-hidden>
          {ping && (
            <span className='bg-status-good/50 absolute inline-flex size-full animate-ping rounded-full' />
          )}
          <span
            className={cn('relative inline-flex size-2 rounded-full', dot)}
          />
        </span>
        {label}
        {state !== 'live' && since !== null && (
          <span className='font-normal normal-case tabular-nums'>
            updated {formatDuration(since)} ago
          </span>
        )}
      </span>
      {clockMs != null && startMs != null && (
        <span
          className='flex items-center gap-1.5 px-3'
          title='How long this run has been going, from its first call event to its latest'
        >
          <Clock className='text-primary size-3.5' aria-hidden />
          <span className='text-muted-foreground hidden sm:inline'>
            Run time
          </span>
          <span className='font-semibold tabular-nums'>
            {formatElapsed(clockMs - startMs)}
          </span>
        </span>
      )}
    </div>
  );
};

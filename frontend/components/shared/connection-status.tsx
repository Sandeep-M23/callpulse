'use client';

import { Clock } from 'lucide-react';
import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { formatClock, formatDuration } from '@/utils/helpers/format';

const STATES: Record<
  ConnectionState,
  { label: string; segment: string; dot: string; ping: boolean }
> = {
  connecting: {
    label: 'Connecting',
    segment: 'bg-muted text-status-neutral-text',
    dot: 'bg-status-neutral animate-pulse',
    ping: false,
  },
  live: {
    label: 'Live',
    segment: 'bg-status-good/12 text-status-good-text',
    dot: 'bg-status-good',
    ping: true,
  },
  reconnecting: {
    label: 'Reconnecting',
    segment: 'bg-status-warning/15 text-status-warning-text',
    dot: 'bg-status-warning animate-pulse',
    ping: false,
  },
  polling: {
    label: 'Polling',
    segment: 'bg-status-warning/15 text-status-warning-text',
    dot: 'bg-status-warning',
    ping: false,
  },
};

interface ConnectionStatusProps {
  state: ConnectionState;
  lastUpdateAt: number | null;
  /** The run's simulated clock, shown in the second half of the pill. */
  clockMs?: number | null;
  className?: string;
}

/** Two-part pill: connection state (coloured) | simulated clock. */
export const ConnectionStatus = ({
  state,
  lastUpdateAt,
  clockMs,
  className,
}: ConnectionStatusProps) => {
  const now = useNow();
  const { label, segment, dot, ping } = STATES[state];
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
        className={cn(
          'flex items-center gap-2 px-3 font-semibold tracking-wide uppercase',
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
            {formatDuration(since)} ago
          </span>
        )}
      </span>
      {clockMs !== undefined && (
        <span
          className='flex items-center gap-1.5 px-3'
          title='Simulated time: the latest event time seen in this run'
        >
          <Clock className='text-primary size-3.5' aria-hidden />
          <span className='sr-only'>Simulated time</span>
          <span className='font-semibold tabular-nums'>
            {formatClock(clockMs)}
          </span>
          <span className='text-muted-foreground hidden sm:inline'>sim</span>
        </span>
      )}
    </div>
  );
};

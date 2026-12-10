'use client';

import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

const STATES: Record<
  ConnectionState,
  { label: string; dot: string; ring: string }
> = {
  connecting: {
    label: 'Connecting',
    dot: 'bg-status-neutral animate-pulse',
    ring: '',
  },
  live: {
    label: 'Live',
    dot: 'bg-status-good',
    ring: 'bg-status-good/40 animate-ping',
  },
  reconnecting: {
    label: 'Reconnecting',
    dot: 'bg-status-warning animate-pulse',
    ring: '',
  },
  polling: {
    label: 'Stream down · polling',
    dot: 'bg-status-warning',
    ring: '',
  },
};

interface ConnectionStatusProps {
  state: ConnectionState;
  lastUpdateAt: number | null;
  className?: string;
}

export const ConnectionStatus = ({
  state,
  lastUpdateAt,
  className,
}: ConnectionStatusProps) => {
  const now = useNow();
  const { label, dot, ring } = STATES[state];
  const since = now && lastUpdateAt ? now - lastUpdateAt : null;

  return (
    <div
      role='status'
      aria-live='polite'
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-medium',
        (state === 'reconnecting' || state === 'polling') &&
          'border-status-warning bg-status-warning/10',
        className
      )}
    >
      <span className='relative flex size-2' aria-hidden>
        {ring && (
          <span
            className={cn('absolute inline-flex size-full rounded-full', ring)}
          />
        )}
        <span className={cn('relative inline-flex size-2 rounded-full', dot)} />
      </span>
      {label}
      {state !== 'live' && since !== null && (
        <span className='text-muted-foreground tabular-nums'>
          · {formatDuration(since)} ago
        </span>
      )}
    </div>
  );
};

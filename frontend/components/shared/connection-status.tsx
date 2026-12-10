'use client';

import { ConnectionState } from '@/hooks/useLiveRun';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

const STATES: Record<ConnectionState, { label: string; dot: string }> = {
  connecting: { label: 'Connecting', dot: 'bg-zinc-400 animate-pulse' },
  live: { label: 'Live', dot: 'bg-emerald-500' },
  reconnecting: { label: 'Reconnecting', dot: 'bg-amber-500 animate-pulse' },
  polling: { label: 'Stream down, polling', dot: 'bg-amber-500' },
};

interface ConnectionStatusProps {
  state: ConnectionState;
  lastUpdateAt: number | null;
}

export const ConnectionStatus = ({
  state,
  lastUpdateAt,
}: ConnectionStatusProps) => {
  const now = useNow();
  const { label, dot } = STATES[state];
  const since = now && lastUpdateAt ? now - lastUpdateAt : null;

  return (
    <div
      className='flex items-center gap-2 text-sm'
      role='status'
      aria-live='polite'
    >
      <span className={cn('size-2 rounded-full', dot)} aria-hidden />
      <span className='font-medium'>{label}</span>
      {state !== 'live' && since !== null && (
        <span className='text-muted-foreground tabular-nums'>
          · last update {formatDuration(since)} ago
        </span>
      )}
    </div>
  );
};

import { PhoneIncoming, UserRound } from 'lucide-react';
import { WaitingCall } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { TrendPill } from '@/components/shared/trend-pill';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';

const SLA_MS = 20_000;

interface QueuePanelProps {
  runId: string;
  calls: WaitingCall[];
  /** The run's "now": waits are measured on the simulated clock. */
  clockMs: number | null;
}

/** Callers on hold, longest first, each with progress toward the 20 s SLA. */
export const QueuePanel = ({ runId, calls, clockMs }: QueuePanelProps) => {
  const overSla = calls.filter(
    (c) =>
      c.queuedAtMs !== null &&
      clockMs !== null &&
      clockMs - c.queuedAtMs > SLA_MS
  ).length;

  return (
    <Panel
      id='queue'
      title='Queue'
      description='Callers on hold, longest first'
      action={
        overSla > 0 ? (
          <TrendPill tone='critical'>{overSla} past 20s</TrendPill>
        ) : (
          <TrendPill tone='accent'>{calls.length} waiting</TrendPill>
        )
      }
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-24 place-items-center text-sm'>
          No one is waiting.
        </p>
      ) : (
        <ul className='divide-border max-h-[420px] divide-y overflow-y-auto'>
          {calls.map((call) => {
            const wait =
              call.queuedAtMs !== null && clockMs !== null
                ? clockMs - call.queuedAtMs
                : null;
            const late = wait !== null && wait > SLA_MS;
            return (
              <li
                key={call.callId}
                className='space-y-2.5 py-3 first:pt-0 last:pb-0'
              >
                <div className='flex items-center gap-3'>
                  <span className='bg-primary/15 text-primary grid size-8 shrink-0 place-items-center rounded-full'>
                    <UserRound className='size-4' aria-hidden />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-medium tabular-nums'>
                      {call.from ?? 'Unknown caller'}
                    </p>
                    <p className='text-muted-foreground flex items-center gap-1.5 text-[11px]'>
                      #{shortId(call.callId, runId)} ·{' '}
                      {call.queue ?? 'no queue'}
                      {call.ringingAgentId && (
                        <>
                          <span aria-hidden>·</span>
                          <PhoneIncoming className='size-3' aria-hidden />
                          ringing {shortId(call.ringingAgentId, runId)}
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums',
                      late && 'text-status-critical-text'
                    )}
                  >
                    {formatDuration(wait)}
                  </span>
                </div>
                <div
                  className='bg-surface-track h-1.5 rounded-full'
                  aria-hidden
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      late ? 'bg-status-critical' : 'bg-primary'
                    )}
                    style={{
                      width: `${wait === null ? 0 : Math.min(wait / SLA_MS, 1) * 100}%`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

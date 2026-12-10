import { PhoneIncoming } from 'lucide-react';
import { WaitingCall } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { TrendPill } from '@/components/shared/trend-pill';
import { cn } from '@/lib/utils';
import { formatDuration, shortId } from '@/utils/helpers/format';
import { SLA_MS } from './sla';

interface QueuePanelProps {
  runId: string;
  calls: WaitingCall[];
  /** The run's "now": waits are measured on the simulated clock. */
  clockMs: number | null;
  className?: string;
}

/** Callers on hold, longest first; bars fill toward the 20 s SLA. */
export const QueuePanel = ({
  runId,
  calls,
  clockMs,
  className,
}: QueuePanelProps) => {
  const overSla = calls.filter(
    (c) =>
      c.queuedAtMs !== null &&
      clockMs !== null &&
      clockMs - c.queuedAtMs > SLA_MS
  ).length;

  return (
    <Panel
      title='Queue'
      meta={calls.length}
      className={className}
      scroll
      action={
        overSla > 0 ? (
          <TrendPill tone='critical'>{overSla} past 20s</TrendPill>
        ) : undefined
      }
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-24 place-items-center text-sm'>
          No one is waiting.
        </p>
      ) : (
        <ul className='space-y-3'>
          {calls.map((call) => {
            const wait =
              call.queuedAtMs !== null && clockMs !== null
                ? clockMs - call.queuedAtMs
                : null;
            const late = wait !== null && wait > SLA_MS;
            return (
              <li key={call.callId} className='space-y-1.5'>
                <div className='flex items-baseline justify-between gap-2'>
                  <p className='min-w-0 truncate text-[13px] font-medium tabular-nums'>
                    {call.from ?? 'Unknown caller'}
                  </p>
                  <span
                    className={cn(
                      'shrink-0 text-[13px] font-semibold tabular-nums',
                      late ? TONES.critical.text : TONES.waiting.text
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
                      late ? TONES.critical.mark : TONES.waiting.mark
                    )}
                    style={{
                      width: `${wait === null ? 0 : Math.min(wait / SLA_MS, 1) * 100}%`,
                    }}
                  />
                </div>
                <p className='text-muted-foreground flex items-center gap-1 text-[11px]'>
                  #{shortId(call.callId, runId)} · {call.queue ?? 'no queue'}
                  {call.ringingAgentId && (
                    <>
                      <span aria-hidden>·</span>
                      <PhoneIncoming className='size-3' aria-hidden />
                      ringing {shortId(call.ringingAgentId, runId)}
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

import { PhoneIncoming } from 'lucide-react';
import { WaitingCall } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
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
      title='Queue'
      description={
        calls.length
          ? `${calls.length} waiting${overSla ? ` · ${overSla} past 20s` : ''}`
          : 'Callers on hold, longest first'
      }
      contentClassName='p-0'
    >
      {calls.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-40 place-items-center p-5 text-sm'>
          No one is waiting.
        </p>
      ) : (
        <ul className='max-h-[280px] divide-y overflow-y-auto'>
          {calls.map((call) => {
            const wait =
              call.queuedAtMs !== null && clockMs !== null
                ? clockMs - call.queuedAtMs
                : null;
            const late = wait !== null && wait > SLA_MS;
            return (
              <li key={call.callId} className='space-y-2 px-5 py-3'>
                <div className='flex items-baseline justify-between gap-3'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2 text-sm font-medium'>
                      <span className='font-mono text-xs'>
                        {shortId(call.callId, runId)}
                      </span>
                      <span className='text-muted-foreground truncate text-xs font-normal tabular-nums'>
                        {call.from ?? 'Unknown caller'}
                      </span>
                    </div>
                    <div className='text-muted-foreground flex items-center gap-1.5 text-xs'>
                      {call.queue ?? 'No queue'}
                      {call.ringingAgentId && (
                        <>
                          <span aria-hidden>·</span>
                          <PhoneIncoming className='size-3' aria-hidden />
                          Ringing {shortId(call.ringingAgentId, runId)}
                        </>
                      )}
                    </div>
                  </div>
                  <div
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums',
                      late && 'text-status-critical'
                    )}
                  >
                    {formatDuration(wait)}
                  </div>
                </div>
                <div className='bg-muted h-1 rounded-full' aria-hidden>
                  <div
                    className={cn(
                      'h-full rounded-full',
                      late ? 'bg-status-critical' : 'bg-series-waiting'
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

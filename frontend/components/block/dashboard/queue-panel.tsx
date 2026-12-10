'use client';

import { useState } from 'react';
import { PhoneIncoming } from 'lucide-react';
import { AgentView, WaitingCall } from '@/@types/api';
import { FilterChips } from '@/components/shared/filter-chips';
import { Panel } from '@/components/shared/panel';
import { TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import {
  agentLabel,
  callLabel,
  formatDuration,
  formatPhone,
} from '@/utils/helpers/format';
import { SLA_MS } from './sla';

interface QueuePanelProps {
  runId: string;
  calls: WaitingCall[];
  /** Roster, to name the agent a call is ringing. */
  agents: AgentView[];
  /** The run's "now": waits are measured on the simulated clock. */
  clockMs: number | null;
  className?: string;
}

const ALL = 'all';

/** Callers on hold, longest first, filterable by queue; bars fill toward the 20s SLA. */
export const QueuePanel = ({
  runId,
  calls,
  agents,
  clockMs,
  className,
}: QueuePanelProps) => {
  const agentNames = new Map(agents.map((a) => [a.agentId, a.name]));
  const [queue, setQueue] = useState<string>(ALL);
  const names = [...new Set(calls.map((c) => c.queue ?? 'none'))].sort();
  // A queue can empty out while selected; fall back to all rather than show nothing.
  const active = queue === ALL || names.includes(queue) ? queue : ALL;
  const visible =
    active === ALL
      ? calls
      : calls.filter((c) => (c.queue ?? 'none') === active);

  return (
    <Panel
      title='Waiting now'
      description='Longest hold first'
      className={className}
      scroll
      toolbar={
        names.length > 1 && (
          <FilterChips
            label='Queue'
            value={active}
            onChange={setQueue}
            options={[
              { value: ALL, label: 'All', count: calls.length },
              ...names.map((name) => ({
                value: name,
                label:
                  name === 'none'
                    ? 'No queue'
                    : name[0].toUpperCase() + name.slice(1),
                count: calls.filter((c) => (c.queue ?? 'none') === name).length,
              })),
            ]}
          />
        )
      }
    >
      {visible.length === 0 ? (
        <p className='text-muted-foreground grid h-full min-h-32 place-items-center text-sm'>
          No one is waiting.
        </p>
      ) : (
        <ul className='divide-border divide-y'>
          {visible.map((call) => {
            const wait =
              call.queuedAtMs !== null && clockMs !== null
                ? clockMs - call.queuedAtMs
                : null;
            const late = wait !== null && wait > SLA_MS;
            const tone = late ? TONES.critical : TONES.waiting;
            return (
              <li key={call.callId} className='space-y-2 py-3.5 first:pt-0'>
                <div className='flex items-baseline justify-between gap-3'>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-medium'>
                      {callLabel(call.callId, runId)}
                      <span className='text-muted-foreground font-normal tabular-nums'>
                        {' · '}
                        {call.from ? formatPhone(call.from) : 'unknown caller'}
                      </span>
                    </p>
                    <p className='text-muted-foreground flex items-center gap-1 text-xs'>
                      {call.queue ? `${call.queue} queue` : 'no queue'}
                      {call.ringingAgentId && (
                        <>
                          <span aria-hidden>·</span>
                          <PhoneIncoming className='size-3' aria-hidden />
                          ringing{' '}
                          {agentLabel(call.ringingAgentId, runId, agentNames)}
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums',
                      tone.text
                    )}
                  >
                    {formatDuration(wait)}
                  </span>
                </div>
                <div className='bg-surface-track h-1 rounded-full' aria-hidden>
                  <div
                    className={cn('h-full rounded-full', tone.mark)}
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

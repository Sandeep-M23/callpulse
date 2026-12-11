import { QueueRowProps } from '@/@types/components/block/dashboard.types';
import { cn } from 'cn';
import { ROW_ENTER } from '@/utils/constants/motion';
import { SLA_MS } from '@/utils/constants/sla';
import { TONES } from '@/utils/constants/tones';
import {
  agentLabel,
  callLabel,
  formatDuration,
  formatPhone,
} from '@/utils/helpers/format';
import { slaFillPercent, waitOf } from '@/utils/helpers/queue';
import { PhoneIncoming } from 'lucide-react';

// One waiting caller: number, queue, ringing agent, wait time and SLA bar.
export const QueueRow = ({
  call,
  runId,
  clockMs,
  agentNames,
}: QueueRowProps) => {
  const wait = waitOf(call, clockMs);
  const tone = wait !== null && wait > SLA_MS ? TONES.critical : TONES.waiting;

  return (
    <li className={cn('space-y-2 py-3.5 first:pt-0', ROW_ENTER)}>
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
                ringing {agentLabel(call.ringingAgentId, runId, agentNames)}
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
          style={{ width: `${slaFillPercent(wait)}%` }}
        />
      </div>
    </li>
  );
};

'use client';

import { Activity } from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import { PopoverHeading } from '@/components/shared/popover-row';
import { Tone, TONES } from '@/components/shared/tones';
import { TrendPill } from '@/components/shared/trend-pill';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/helpers/format';

interface Row {
  label: string;
  value: string | number;
  /** Tone when the value needs a look; rows without one stay neutral. */
  tone: Tone;
}

const Group = ({ title, rows }: { title: string; rows: Row[] }) => (
  <div className='space-y-2.5'>
    <h3 className='text-label-foreground text-[11px] font-semibold tracking-wide uppercase'>
      {title}
    </h3>
    {/* A coloured dot per row: the tone says whether the number needs a look. */}
    {rows.map((row) => (
      <div key={row.label} className='flex items-center gap-2.5 text-sm'>
        <span
          className={cn('size-2 shrink-0 rounded-full', TONES[row.tone].mark)}
          aria-hidden
        />
        <span className='text-subtle-foreground flex-1'>{row.label}</span>
        <span
          className={cn(
            'font-semibold tabular-nums',
            row.tone !== 'neutral' && TONES[row.tone].text
          )}
        >
          {row.value}
        </span>
      </div>
    ))}
  </div>
);

interface HealthButtonProps {
  delivery: RunSnapshot['delivery'];
  pipeline: RunSnapshot['pipeline'];
}

/** Webhook delivery and processing health, out of the way until something needs a look. */
export const HealthButton = ({ delivery, pipeline }: HealthButtonProps) => {
  const flag = (bad: boolean, tone: Tone = 'warning'): Tone =>
    bad ? tone : 'neutral';
  const attention =
    delivery.rejectedInvalid > 0 ||
    delivery.rejectedSignatureLastHour > 0 ||
    pipeline.pending > 0 ||
    pipeline.quarantined > 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label={
            attention
              ? 'System health: needs attention'
              : 'System health: all good'
          }
          className='bg-card hover:text-primary focus-visible:ring-ring data-[state=open]:text-primary relative grid size-10 shrink-0 place-items-center rounded-full border outline-none focus-visible:ring-2'
        >
          <Activity className='size-4' aria-hidden />
          <span
            className={cn(
              'ring-card absolute top-2 right-2 size-2 rounded-full ring-2',
              attention ? TONES.warning.mark : TONES.good.mark
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80 space-y-5 rounded-[14px] p-4'>
        <PopoverHeading
          title='System health'
          aside={
            <TrendPill tone={attention ? 'warning' : 'good'}>
              {attention ? 'Needs a look' : 'All good'}
            </TrendPill>
          }
        />
        <Group
          title='Webhooks'
          rows={[
            {
              label: 'Accepted',
              value: delivery.accepted,
              tone: 'good',
            },
            {
              label: 'Duplicates ignored',
              value: delivery.duplicate,
              tone: 'progress',
            },
            {
              label: 'Unknown types',
              value: delivery.ignored,
              tone: 'neutral',
            },
            {
              label: 'Malformed',
              value: delivery.rejectedInvalid,
              tone: flag(delivery.rejectedInvalid > 0),
            },
            {
              label: 'Bad signatures (1h)',
              value: delivery.rejectedSignatureLastHour,
              tone: flag(delivery.rejectedSignatureLastHour > 0, 'critical'),
            },
          ]}
        />
        <Group
          title='Processing'
          rows={[
            {
              label: 'Backlog',
              value: pipeline.pending,
              tone: flag(pipeline.pending > 0, 'waiting'),
            },
            ...(pipeline.oldestPendingAgeMs !== null
              ? [
                  {
                    label: 'Oldest pending',
                    value: formatDuration(pipeline.oldestPendingAgeMs),
                    tone: 'waiting' as Tone,
                  },
                ]
              : []),
            {
              label: 'Quarantined',
              value: pipeline.quarantined,
              tone: flag(pipeline.quarantined > 0, 'critical'),
            },
          ]}
        />
      </PopoverContent>
    </Popover>
  );
};

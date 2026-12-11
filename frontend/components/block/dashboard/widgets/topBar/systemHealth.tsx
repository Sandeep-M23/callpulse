'use client';

import {
  HealthButtonProps,
  HealthRow,
} from '@/@types/components/block/dashboard.types';
import { Tone } from '@/@types/components/shared.types';
import { PopoverHeading } from '@/components/shared/popover/popoverRow';
import { TrendPill } from '@/components/shared/trendPill/trendPill';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from 'cn';
import { TONES } from '@/utils/constants/tones';
import { formatDuration } from '@/utils/helpers/format';
import { Activity } from 'lucide-react';

// Titled list of health rows, each with a tone dot, hint and value.
const Group = ({ title, rows }: { title: string; rows: HealthRow[] }) => (
  <div className='space-y-2.5'>
    <h3 className='text-label-foreground text-[11px] font-semibold tracking-wide uppercase'>
      {title}
    </h3>
    {rows.map((row) => (
      <div key={row.label} className='flex items-start gap-2.5 text-sm'>
        <span
          className={cn(
            'mt-1.5 size-2 shrink-0 rounded-full',
            TONES[row.tone].mark
          )}
          aria-hidden
        />
        <span className='min-w-0 flex-1'>
          <span className='text-subtle-foreground block'>{row.label}</span>
          <span className='text-muted-foreground block text-[11px]'>
            {row.hint}
          </span>
        </span>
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

// Health popover for webhook delivery and the event pipeline, flagged when something needs attention.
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
              {attention ? 'Needs attention' : 'All good'}
            </TrendPill>
          }
        />
        <p className='text-muted-foreground text-xs'>
          Whether call events from the phone system are arriving safely and
          reaching the dashboard.
        </p>
        <Group
          title='Incoming events'
          rows={[
            {
              label: 'Received',
              hint: 'Saved and counted on the dashboard',
              value: delivery.accepted,
              tone: 'good',
            },
            {
              label: 'Duplicates skipped',
              hint: 'Sent more than once; counted only once',
              value: delivery.duplicate,
              tone: 'progress',
            },
            {
              label: 'Unrecognised events',
              hint: 'Event types this dashboard does not use',
              value: delivery.ignored,
              tone: 'neutral',
            },
            {
              label: 'Rejected: invalid data',
              hint: 'Missing or badly formed fields',
              value: delivery.rejectedInvalid,
              tone: flag(delivery.rejectedInvalid > 0),
            },
            {
              label: 'Rejected: failed security check',
              hint: 'Signature did not match, in the last hour',
              value: delivery.rejectedSignatureLastHour,
              tone: flag(delivery.rejectedSignatureLastHour > 0, 'critical'),
            },
          ]}
        />
        <Group
          title='Processing'
          rows={[
            {
              label: 'Waiting to be processed',
              hint: 'Received but not yet on the dashboard',
              value: pipeline.pending,
              tone: flag(pipeline.pending > 0, 'waiting'),
            },
            ...(pipeline.oldestPendingAgeMs !== null
              ? [
                  {
                    label: 'Oldest waiting for',
                    hint: 'How long the oldest one has waited',
                    value: formatDuration(pipeline.oldestPendingAgeMs),
                    tone: 'waiting' as Tone,
                  },
                ]
              : []),
            {
              label: 'Set aside after errors',
              hint: 'Failed repeatedly and need investigation',
              value: pipeline.quarantined,
              tone: flag(pipeline.quarantined > 0, 'critical'),
            },
          ]}
        />
      </PopoverContent>
    </Popover>
  );
};

'use client';

import { Gauge, Hourglass, PhoneMissed, Target, Timer } from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import { Panel } from '@/components/shared/panel';
import { PillTone, TrendPill } from '@/components/shared/trend-pill';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  formatClock,
  formatDuration,
  formatPercent,
} from '@/utils/helpers/format';

export const SLA_TARGET_OPTIONS = [60, 70, 80, 90, 95];
/** Too few resolved calls make the percentage meaningless. */
export const SLA_MIN_RESOLVED_CALLS = 5;
const SLA_MS = 20_000;

export type SlaState = 'on_target' | 'below_target' | 'insufficient';

interface MetricProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  pill: { tone: PillTone; text: string };
}

const Metric = ({ icon: Icon, label, value, pill }: MetricProps) => (
  <div className='min-w-0 space-y-1'>
    <div className='flex flex-wrap items-end gap-1.5'>
      <span className='text-3xl font-medium tracking-tight tabular-nums sm:text-4xl'>
        {value}
      </span>
      <TrendPill tone={pill.tone} className='mb-2'>
        {pill.text}
      </TrendPill>
    </div>
    <div className='text-subtle-foreground flex items-center gap-1 text-sm font-medium sm:text-base'>
      <Icon className='size-3.5 shrink-0' aria-hidden />
      <span className='truncate'>{label}</span>
    </div>
  </div>
);

interface OverviewCardProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
  onSlaTargetChange: (value: number) => void;
}

/** Template "Analytics report" strip: four headline numbers plus the call mix. */
export const OverviewCard = ({
  snapshot,
  slaTarget,
  slaState,
  onSlaTargetChange,
}: OverviewCardProps) => {
  const { stats, waiting, clockMs } = snapshot;
  const resolved = stats.answered + stats.abandoned;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;
  const abandonRate = resolved ? (stats.abandoned / resolved) * 100 : 0;

  const slaPill: MetricProps['pill'] =
    slaState === 'on_target'
      ? { tone: 'good', text: 'On target' }
      : slaState === 'below_target'
        ? { tone: 'critical', text: `Below ${slaTarget}%` }
        : { tone: 'neutral', text: 'Too few calls' };

  const segments = [
    { label: 'Waiting', value: stats.waiting, className: 'bg-series-waiting' },
    {
      label: 'In progress',
      value: stats.in_progress,
      className: 'bg-series-in-progress',
    },
    {
      label: 'Completed',
      value: stats.answered - stats.in_progress,
      className: 'bg-status-good',
    },
    {
      label: 'Abandoned',
      value: stats.abandoned,
      className: 'bg-status-critical',
    },
  ];
  const other = Math.max(
    0,
    stats.total_calls - segments.reduce((sum, s) => sum + s.value, 0)
  );
  if (other)
    segments.push({
      label: 'Ended unanswered',
      value: other,
      className: 'bg-status-warning',
    });

  return (
    <Panel
      title='Live overview'
      description={`${stats.total_calls} calls · sim time ${formatClock(clockMs)}`}
      action={
        <Select
          value={String(slaTarget)}
          onValueChange={(v) => onSlaTargetChange(Number(v))}
        >
          <SelectTrigger
            aria-label='SLA target'
            className='bg-surface-raised text-subtle-foreground h-9 gap-1.5 rounded-full border-0 px-3 text-xs shadow-[0_1px_3px_#0508114d]'
          >
            <Target className='size-3.5' aria-hidden />
            <span>SLA target</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SLA_TARGET_OPTIONS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      contentClassName='space-y-7'
    >
      <div className='grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0 xl:divide-x'>
        <div className='xl:pr-8'>
          <Metric
            icon={Gauge}
            label='Answered within 20s'
            value={formatPercent(stats.sla_percent)}
            pill={slaPill}
          />
        </div>
        <div className='xl:px-8'>
          <Metric
            icon={Hourglass}
            label='Calls waiting'
            value={String(stats.waiting)}
            pill={{
              tone:
                longestWait !== null && longestWait > SLA_MS
                  ? 'critical'
                  : 'neutral',
              text: `Longest ${formatDuration(longestWait)}`,
            }}
          />
        </div>
        <div className='xl:px-8'>
          <Metric
            icon={Timer}
            label='Average wait'
            value={`${stats.avg_wait_seconds.toFixed(1)}s`}
            pill={{ tone: 'accent', text: `${stats.answered} answered` }}
          />
        </div>
        <div className='xl:pl-8'>
          <Metric
            icon={PhoneMissed}
            label='Abandoned'
            value={String(stats.abandoned)}
            pill={{
              tone: stats.abandoned ? 'critical' : 'good',
              text: `${formatPercent(abandonRate)} rate`,
            }}
          />
        </div>
      </div>

      <div className='space-y-3'>
        <div
          className='bg-surface-track flex h-2 gap-0.5 overflow-hidden rounded-full'
          role='img'
          aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}
        >
          {stats.total_calls > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => (
                <div
                  key={s.label}
                  className={cn(
                    'h-full first:rounded-l-full last:rounded-r-full',
                    s.className
                  )}
                  style={{ width: `${(s.value / stats.total_calls) * 100}%` }}
                  title={`${s.label}: ${s.value}`}
                />
              ))}
        </div>
        <ul className='flex flex-wrap gap-x-6 gap-y-2 text-xs'>
          {segments.map((s) => (
            <li
              key={s.label}
              className='text-subtle-foreground flex items-center gap-1.5'
            >
              <span
                className={cn('size-1.5 rounded-full', s.className)}
                aria-hidden
              />
              {s.label}
              <span className='text-foreground font-medium tabular-nums'>
                {s.value}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
};

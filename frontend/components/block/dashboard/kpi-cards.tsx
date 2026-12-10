'use client';

import {
  CircleCheck,
  CircleHelp,
  Gauge,
  Hourglass,
  PhoneMissed,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { formatDuration, formatPercent } from '@/utils/helpers/format';

export const SLA_TARGET_OPTIONS = [60, 70, 80, 90, 95];
/** Too few resolved calls make the percentage meaningless. */
export const SLA_MIN_RESOLVED_CALLS = 5;
const SLA_MS = 20_000;

export type SlaState = 'on_target' | 'below_target' | 'insufficient';

interface KpiCardProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  footer: React.ReactNode;
  children?: React.ReactNode;
  emphasis?: 'critical';
}

const KpiCard = ({
  label,
  icon: Icon,
  value,
  footer,
  children,
  emphasis,
}: KpiCardProps) => (
  <div
    className={cn(
      'bg-card flex flex-col gap-3 rounded-xl border p-5',
      emphasis === 'critical' && 'border-status-critical/50'
    )}
  >
    <div className='text-muted-foreground flex items-center justify-between text-xs font-medium'>
      {label}
      <Icon className='size-4' aria-hidden />
    </div>
    <div className='text-3xl font-semibold tracking-tight tabular-nums'>
      {value}
    </div>
    {children}
    <div className='text-muted-foreground mt-auto text-xs'>{footer}</div>
  </div>
);

const SLA_CHIP: Record<
  SlaState,
  { label: string; icon: typeof CircleCheck; dot: string }
> = {
  on_target: { label: 'On target', icon: CircleCheck, dot: 'bg-status-good' },
  below_target: {
    label: 'Below target',
    icon: TriangleAlert,
    dot: 'bg-status-critical',
  },
  insufficient: {
    label: 'Too few calls',
    icon: CircleHelp,
    dot: 'bg-status-neutral',
  },
};

interface KpiCardsProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
  onSlaTargetChange: (value: number) => void;
}

export const KpiCards = ({
  snapshot,
  slaTarget,
  slaState,
  onSlaTargetChange,
}: KpiCardsProps) => {
  const { stats, waiting, clockMs } = snapshot;
  const resolved = stats.answered + stats.abandoned;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;
  const abandonRate = resolved ? (stats.abandoned / resolved) * 100 : 0;
  const chip = SLA_CHIP[slaState];
  const ChipIcon = chip.icon;
  const met = slaState === 'on_target';

  return (
    <section
      aria-label='Key metrics'
      className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'
    >
      <KpiCard
        label='Service level'
        icon={Gauge}
        value={formatPercent(stats.sla_percent)}
        emphasis={slaState === 'below_target' ? 'critical' : undefined}
        footer={
          <div className='flex items-center justify-between gap-2'>
            <span>Answered within 20s</span>
            <Select
              value={String(slaTarget)}
              onValueChange={(v) => onSlaTargetChange(Number(v))}
            >
              <SelectTrigger
                size='sm'
                className='h-7 gap-1 px-2 text-xs'
                aria-label='SLA target'
              >
                <span className='text-muted-foreground'>Target</span>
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
          </div>
        }
      >
        {/* Bullet bar: fill is the value, the tick is the target. */}
        <div className='space-y-2'>
          <div className='bg-muted relative h-2 rounded-full' aria-hidden>
            <div
              className={cn(
                'h-full rounded-full',
                met
                  ? 'bg-status-good'
                  : slaState === 'below_target'
                    ? 'bg-status-critical'
                    : 'bg-status-neutral'
              )}
              style={{ width: `${Math.min(stats.sla_percent, 100)}%` }}
            />
            <div
              className='bg-foreground absolute -top-1 h-4 w-0.5 rounded-full'
              style={{ left: `calc(${slaTarget}% - 1px)` }}
            />
          </div>
          <span className='inline-flex items-center gap-1.5 text-xs font-medium'>
            <span
              className={cn('size-1.5 rounded-full', chip.dot)}
              aria-hidden
            />
            <ChipIcon className='text-muted-foreground size-3' aria-hidden />
            {chip.label}
          </span>
        </div>
      </KpiCard>

      <KpiCard
        label='Calls waiting'
        icon={Hourglass}
        value={String(stats.waiting)}
        footer={
          <>
            Longest wait{' '}
            <span
              className={cn(
                'text-foreground font-medium tabular-nums',
                longestWait !== null &&
                  longestWait > SLA_MS &&
                  'text-status-critical'
              )}
            >
              {formatDuration(longestWait)}
            </span>
          </>
        }
      />

      <KpiCard
        label='Average wait'
        icon={Timer}
        value={`${stats.avg_wait_seconds.toFixed(1)}s`}
        footer={
          <>
            Across{' '}
            <span className='text-foreground font-medium tabular-nums'>
              {stats.answered}
            </span>{' '}
            answered calls
          </>
        }
      />

      <KpiCard
        label='Abandoned'
        icon={PhoneMissed}
        value={String(stats.abandoned)}
        footer={
          <>
            <span className='text-foreground font-medium tabular-nums'>
              {formatPercent(abandonRate)}
            </span>{' '}
            of {resolved} resolved calls
          </>
        }
      />
    </section>
  );
};

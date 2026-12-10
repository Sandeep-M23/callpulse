import {
  CircleCheck,
  CircleHelp,
  Gauge,
  Hourglass,
  PhoneCall,
  PhoneMissed,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import { Tone } from '@/components/shared/tones';
import { TrendPill } from '@/components/shared/trend-pill';
import { cn } from '@/lib/utils';
import { formatDuration, formatPercent } from '@/utils/helpers/format';
import { SLA_MS, SlaState } from './sla';

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  footer: React.ReactNode;
}

// Compact white tile with a solid brand icon: icon, label, value, one line of context.
const StatCard = ({ icon: Icon, label, value, footer }: StatCardProps) => (
  <div className='bg-card shadow-card flex min-w-0 items-center gap-3.5 rounded-[16px] border px-4 py-3.5'>
    <span className='bg-primary text-primary-foreground grid size-11 shrink-0 place-items-center rounded-[12px]'>
      <Icon className='size-5' aria-hidden />
    </span>
    <div className='min-w-0'>
      <p className='text-subtle-foreground truncate text-xs font-medium'>
        {label}
      </p>
      <p className='text-xl leading-tight font-semibold tabular-nums'>
        {value}
      </p>
      <p className='text-muted-foreground truncate text-[11px]'>{footer}</p>
    </div>
  </div>
);

export const StatCards = ({ snapshot }: { snapshot: RunSnapshot }) => {
  const { stats, waiting, clockMs } = snapshot;
  const resolved = stats.answered + stats.abandoned;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;

  return (
    <section
      aria-label='Key metrics'
      className='grid grid-cols-2 gap-4 xl:grid-cols-4'
    >
      <StatCard
        icon={Hourglass}
        label='Calls waiting'
        value={String(stats.waiting)}
        footer={
          longestWait === null ? (
            'No one on hold'
          ) : (
            <>
              Longest{' '}
              <span
                className={cn(
                  'font-semibold',
                  longestWait > SLA_MS
                    ? 'text-status-critical-text'
                    : 'text-foreground'
                )}
              >
                {formatDuration(longestWait)}
              </span>
            </>
          )
        }
      />
      <StatCard
        icon={PhoneCall}
        label='In progress'
        value={String(stats.in_progress)}
        footer={`${stats.answered} answered in total`}
      />
      <StatCard
        icon={Timer}
        label='Average wait'
        value={formatDuration(stats.avg_wait_seconds * 1000)}
        footer='Queue to answer'
      />
      <StatCard
        icon={PhoneMissed}
        label='Abandoned'
        value={String(stats.abandoned)}
        footer={`${formatPercent(resolved ? (stats.abandoned / resolved) * 100 : 0)} of ${resolved} resolved`}
      />
    </section>
  );
};

const SLA_TAG: Record<
  SlaState,
  { tone: Tone; text: string; icon: typeof CircleCheck }
> = {
  on_target: { tone: 'good', text: 'On target', icon: CircleCheck },
  below_target: { tone: 'critical', text: 'Below target', icon: TriangleAlert },
  insufficient: {
    tone: 'neutral',
    text: 'Needs 5 resolved calls',
    icon: CircleHelp,
  },
};

interface ServiceLevelBarProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
}

/** The headline metric as its own full-width bar: value, state, and a bullet bar to the target. */
export const ServiceLevelBar = ({
  snapshot,
  slaTarget,
  slaState,
}: ServiceLevelBarProps) => {
  const { stats } = snapshot;
  const tag = SLA_TAG[slaState];
  const fill = Math.min(stats.sla_percent, 100);

  return (
    // One slim row: label + value + state | bullet bar | target and sample size.
    <section
      aria-label='Service level'
      className='bg-card shadow-card flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[16px] border px-4 py-2.5'
    >
      <div className='flex shrink-0 items-center gap-2.5'>
        <span className='bg-primary text-primary-foreground grid size-8 place-items-center rounded-[9px]'>
          <Gauge className='size-4' aria-hidden />
        </span>
        <span className='text-subtle-foreground text-sm font-medium'>
          Service level
        </span>
        <span className='text-lg font-semibold tabular-nums'>
          {formatPercent(stats.sla_percent)}
        </span>
        <TrendPill tone={tag.tone} icon={tag.icon}>
          {tag.text}
        </TrendPill>
      </div>

      <div className='bg-surface-track relative h-2 min-w-40 flex-1 rounded-full'>
        <div
          className={cn(
            'h-full rounded-full',
            slaState === 'below_target' ? 'bg-status-critical' : 'bg-primary'
          )}
          style={{ width: `${fill}%` }}
        />
        <div
          className='bg-foreground absolute -top-1 h-4 w-0.5 rounded-full'
          style={{ left: `calc(${slaTarget}% - 1px)` }}
          aria-hidden
        />
      </div>

      <p className='text-muted-foreground shrink-0 text-xs'>
        Target{' '}
        <span className='text-foreground font-semibold'>{slaTarget}%</span> ·
        answered ≤ 20s · {stats.answered + stats.abandoned} resolved
      </p>
    </section>
  );
};

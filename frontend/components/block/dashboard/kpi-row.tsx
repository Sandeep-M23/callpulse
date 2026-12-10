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

// Compact brand-purple tile: icon, label, value, one line of context.
const StatCard = ({ icon: Icon, label, value, footer }: StatCardProps) => (
  <div className='bg-primary text-primary-foreground flex min-w-0 items-center gap-3 rounded-[16px] px-4 py-3.5'>
    <span className='grid size-10 shrink-0 place-items-center rounded-full bg-white/15'>
      <Icon className='size-[18px]' aria-hidden />
    </span>
    <div className='min-w-0'>
      <p className='truncate text-xs font-medium text-white/80'>{label}</p>
      <p className='text-xl leading-tight font-semibold tabular-nums'>
        {value}
      </p>
      <p className='truncate text-[11px] text-white/75'>{footer}</p>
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
                  longestWait > SLA_MS &&
                    'text-white underline decoration-2 underline-offset-2'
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
    <section
      aria-label='Service level'
      className='bg-card shadow-card flex flex-col gap-4 rounded-[20px] border px-5 py-4 md:flex-row md:items-center md:gap-8'
    >
      <div className='flex shrink-0 items-center gap-3'>
        <span className='bg-secondary text-primary grid size-10 place-items-center rounded-[10px]'>
          <Gauge className='size-5' aria-hidden />
        </span>
        <div>
          <p className='text-subtle-foreground text-xs font-medium'>
            Service level
          </p>
          <div className='flex items-center gap-2'>
            <p className='text-2xl leading-tight font-semibold tabular-nums'>
              {formatPercent(stats.sla_percent)}
            </p>
            <TrendPill tone={tag.tone} icon={tag.icon}>
              {tag.text}
            </TrendPill>
          </div>
        </div>
      </div>

      <div className='min-w-0 flex-1 space-y-2'>
        <div className='relative pt-5'>
          {/* Target marker with its label above the track. */}
          <span
            className='text-foreground absolute top-0 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap'
            style={{ left: `${slaTarget}%` }}
          >
            Target {slaTarget}%
          </span>
          <div className='bg-surface-track relative h-2.5 rounded-full'>
            <div
              className={cn(
                'h-full rounded-full',
                slaState === 'below_target'
                  ? 'bg-status-critical'
                  : 'bg-primary'
              )}
              style={{ width: `${fill}%` }}
            />
            <div
              className='bg-foreground absolute -top-1 h-[18px] w-0.5 rounded-full'
              style={{ left: `calc(${slaTarget}% - 1px)` }}
              aria-hidden
            />
          </div>
        </div>
        <div className='text-muted-foreground flex justify-between text-[11px]'>
          <span>
            Calls answered within 20s, out of {stats.answered + stats.abandoned}{' '}
            resolved
          </span>
          <span className='tabular-nums'>100%</span>
        </div>
      </div>
    </section>
  );
};

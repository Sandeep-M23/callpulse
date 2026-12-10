import {
  CircleCheck,
  CircleHelp,
  Hourglass,
  PhoneCall,
  PhoneMissed,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
import { Tone, TONES } from '@/components/shared/tones';
import { cn } from '@/lib/utils';
import { formatDuration, formatPercent } from '@/utils/helpers/format';
import { SLA_MS, SlaState } from './sla';

interface KpiProps {
  icon: React.ComponentType<{ className?: string }>;
  tone: Tone;
  label: string;
  value: string;
  detail: React.ReactNode;
}

// Every metric card has the same shape; the icon chip carries the concept's tone.
const Kpi = ({ icon: Icon, tone, label, value, detail }: KpiProps) => (
  <div className='bg-card shadow-card flex h-full min-w-0 items-center gap-3 rounded-[20px] p-4'>
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full',
        TONES[tone].chip
      )}
    >
      <Icon className='size-[18px]' aria-hidden />
    </span>
    <div className='min-w-0'>
      <p className='text-subtle-foreground truncate text-xs font-medium'>
        {label}
      </p>
      <p className='text-2xl leading-tight font-semibold tabular-nums'>
        {value}
      </p>
      <p className='text-muted-foreground truncate text-[11px]'>{detail}</p>
    </div>
  </div>
);

const SLA_COPY: Record<
  SlaState,
  { icon: typeof CircleCheck; text: (t: number) => string }
> = {
  on_target: { icon: CircleCheck, text: (t) => `On target (${t}%)` },
  below_target: { icon: TriangleAlert, text: (t) => `Below ${t}% target` },
  insufficient: { icon: CircleHelp, text: () => 'Needs 5 resolved calls' },
};

// The headline metric: same footprint as the others, filled in brand purple.
const ServiceLevel = ({
  value,
  target,
  state,
}: {
  value: number;
  target: number;
  state: SlaState;
}) => {
  const copy = SLA_COPY[state];
  const Icon = copy.icon;
  return (
    <div className='bg-primary text-primary-foreground flex h-full min-w-0 flex-col justify-center gap-2 rounded-[20px] p-4'>
      <div className='flex items-baseline justify-between gap-2'>
        <p className='truncate text-xs font-medium opacity-90'>Service level</p>
        <span className='hidden text-[10px] whitespace-nowrap opacity-80 2xl:inline'>
          answered ≤ 20s
        </span>
      </div>
      <p className='text-2xl leading-tight font-semibold tabular-nums'>
        {formatPercent(value)}
      </p>
      {/* Bullet bar: fill is the value, the tick is the target. */}
      <div className='relative h-1.5 rounded-full bg-white/25' aria-hidden>
        <div
          className='h-full rounded-full bg-white'
          style={{ width: `${Math.min(value, 100)}%` }}
        />
        <div
          className='absolute -top-1 h-3.5 w-0.5 rounded-full bg-white'
          style={{ left: `calc(${target}% - 1px)` }}
        />
      </div>
      <p className='flex items-center gap-1 truncate text-[11px] opacity-90'>
        <Icon className='size-3 shrink-0' aria-hidden />
        {copy.text(target)}
      </p>
    </div>
  );
};

interface KpiRowProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
}

export const KpiRow = ({ snapshot, slaTarget, slaState }: KpiRowProps) => {
  const { stats, waiting, clockMs } = snapshot;
  const resolved = stats.answered + stats.abandoned;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;

  return (
    <section
      aria-label='Key metrics'
      className='grid shrink-0 grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5'
    >
      <div className='col-span-2 md:col-span-1'>
        <ServiceLevel
          value={stats.sla_percent}
          target={slaTarget}
          state={slaState}
        />
      </div>
      <Kpi
        icon={Hourglass}
        tone='waiting'
        label='Calls waiting'
        value={String(stats.waiting)}
        detail={
          longestWait === null ? (
            'Queue is empty'
          ) : (
            <>
              Longest{' '}
              <span
                className={cn(
                  longestWait > SLA_MS &&
                    'text-status-critical-text font-semibold'
                )}
              >
                {formatDuration(longestWait)}
              </span>
            </>
          )
        }
      />
      <Kpi
        icon={PhoneCall}
        tone='progress'
        label='In progress'
        value={String(stats.in_progress)}
        detail={`${stats.answered} answered in total`}
      />
      <Kpi
        icon={Timer}
        tone='neutral'
        label='Average wait'
        value={`${stats.avg_wait_seconds.toFixed(1)}s`}
        detail='Queue to answer'
      />
      <Kpi
        icon={PhoneMissed}
        tone='critical'
        label='Abandoned'
        value={String(stats.abandoned)}
        detail={`${formatPercent(resolved ? (stats.abandoned / resolved) * 100 : 0)} of resolved`}
      />
    </section>
  );
};

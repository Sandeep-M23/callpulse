import { CircleCheck, CircleHelp, TriangleAlert } from 'lucide-react';
import { RunSnapshot } from '@/@types/api';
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

// Four-point sparkle, the decorative motif of the reference banner.
const Sparkle = ({ className }: TClassName) => (
  <svg viewBox='0 0 80 80' className={className} aria-hidden>
    <path
      d='M40 0C43 24 56 37 80 40 56 43 43 56 40 80 37 56 24 43 0 40 24 37 37 24 40 0Z'
      fill='currentColor'
    />
  </svg>
);

const STATE_PILL: Record<
  SlaState,
  { icon: typeof CircleCheck; text: (target: number) => string }
> = {
  on_target: { icon: CircleCheck, text: (target) => `On target · ${target}%` },
  below_target: {
    icon: TriangleAlert,
    text: (target) => `Below ${target}% target`,
  },
  insufficient: {
    icon: CircleHelp,
    text: () => 'Waiting for 5 resolved calls',
  },
};

interface HeroCardProps {
  snapshot: RunSnapshot;
  slaTarget: number;
  slaState: SlaState;
}

/** Template purple banner, carrying the headline number: service level. */
export const HeroCard = ({ snapshot, slaTarget, slaState }: HeroCardProps) => {
  const { stats, waiting, clockMs } = snapshot;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;
  const pill = STATE_PILL[slaState];
  const PillIcon = pill.icon;

  return (
    <section
      id='overview'
      aria-label='Service level'
      className='bg-primary text-primary-foreground relative scroll-mt-28 overflow-hidden rounded-[20px] px-6 py-5'
    >
      <Sparkle className='absolute top-10 right-20 size-20 text-white/15' />
      <Sparkle className='absolute -top-14 right-6 size-16 text-white/10' />
      <Sparkle className='absolute right-40 -bottom-14 size-20 text-white/10' />
      <Sparkle className='absolute top-5 right-48 hidden size-14 text-white/10 sm:block' />

      <div className='relative space-y-4'>
        <p className='text-xs tracking-wide uppercase opacity-90'>
          Live operations · sim {formatClock(clockMs)}
        </p>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold sm:text-3xl'>
            Service level {formatPercent(stats.sla_percent)}
          </h1>
          <p className='text-sm opacity-90'>
            {stats.waiting
              ? `${stats.waiting} caller${stats.waiting === 1 ? '' : 's'} waiting · longest ${formatDuration(longestWait)}${
                  longestWait !== null && longestWait > SLA_MS
                    ? ', past the 20s SLA'
                    : ''
                }`
              : 'No one is waiting right now'}
          </p>
        </div>
        <span className='bg-foreground inline-flex items-center gap-3 rounded-full py-2 pr-2 pl-3 text-xs font-medium'>
          {pill.text(slaTarget)}
          <span className='text-foreground grid size-5 place-items-center rounded-full bg-white'>
            <PillIcon className='size-3' aria-hidden />
          </span>
        </span>
      </div>
    </section>
  );
};

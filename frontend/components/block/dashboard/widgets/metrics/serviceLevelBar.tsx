import { ServiceLevelBarProps } from '@/@types/components/block/dashboard.types';
import { AnimatedNumber } from '@/components/shared/animatedNumber/animatedNumber';
import { TrendPill } from '@/components/shared/trendPill/trendPill';
import { cn } from 'cn';
import { SLA_TAG } from '@/utils/constants/sla';
import { formatPercent } from '@/utils/helpers/format';
import { Gauge } from 'lucide-react';

// Service level percent, state tag and a bar with the target marker.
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
      className='bg-card shadow-card flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[16px] border px-4 py-2.5'
    >
      <div className='flex shrink-0 items-center gap-2.5'>
        <span className='bg-primary/15 text-primary grid size-8 place-items-center rounded-full'>
          <Gauge className='size-4' aria-hidden />
        </span>
        <span className='text-subtle-foreground text-sm font-medium'>
          Service level
        </span>
        <span className='text-lg font-semibold tabular-nums'>
          <AnimatedNumber value={stats.sla_percent} format={formatPercent} />
        </span>
        <TrendPill tone={tag.tone} icon={tag.icon}>
          {tag.text}
        </TrendPill>
      </div>

      <div className='bg-surface-track relative h-2 min-w-40 flex-1 rounded-full'>
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500 ease-out',
            slaState === 'below_target' ? 'bg-status-critical' : 'bg-brand'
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
        <span className='text-foreground font-semibold'>{slaTarget}%</span>{' '}
        answered within 20s · {stats.answered + stats.abandoned} calls handled
      </p>
    </section>
  );
};

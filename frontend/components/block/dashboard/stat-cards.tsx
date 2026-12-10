import { Hourglass, PhoneCall, PhoneMissed, Timer } from 'lucide-react';
import { Stats } from '@/@types/api';
import { formatPercent } from '@/utils/helpers/format';

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail: string;
}

// Template small card: tinted icon circle, grey label, semibold value.
const StatCard = ({ icon: Icon, label, value, detail }: StatCardProps) => (
  <div className='bg-card shadow-card flex items-center gap-4 rounded-xl p-3 pr-4'>
    <span className='bg-primary/20 text-primary grid size-10 shrink-0 place-items-center rounded-full'>
      <Icon className='size-4' aria-hidden />
    </span>
    <div className='min-w-0 space-y-1'>
      <p className='text-subtle-foreground text-xs'>{label}</p>
      <p className='flex items-baseline gap-1.5'>
        <span className='text-lg font-semibold tabular-nums'>{value}</span>
        <span className='text-muted-foreground truncate text-xs'>{detail}</span>
      </p>
    </div>
  </div>
);

export const StatCards = ({ stats }: { stats: Stats }) => {
  const resolved = stats.answered + stats.abandoned;
  return (
    <section
      aria-label='Call metrics'
      className='grid gap-3 sm:grid-cols-2 2xl:grid-cols-4'
    >
      <StatCard
        icon={Hourglass}
        label='Calls waiting'
        value={String(stats.waiting)}
        detail='in queue'
      />
      <StatCard
        icon={PhoneCall}
        label='In progress'
        value={String(stats.in_progress)}
        detail={`of ${stats.answered} answered`}
      />
      <StatCard
        icon={Timer}
        label='Average wait'
        value={`${stats.avg_wait_seconds.toFixed(1)}s`}
        detail='to answer'
      />
      <StatCard
        icon={PhoneMissed}
        label='Abandoned'
        value={String(stats.abandoned)}
        detail={`${formatPercent(resolved ? (stats.abandoned / resolved) * 100 : 0)} rate`}
      />
    </section>
  );
};

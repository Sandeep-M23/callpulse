import { RunSnapshot } from '@/@types/api/runs.types';
import { StatCardProps } from '@/@types/components/block/dashboard.types';
import { AnimatedNumber } from '@/components/shared/animatedNumber/animatedNumber';
import { InfoTip } from '@/components/shared/tooltip/infoTip';
import { cn } from 'cn';
import { SLA_MS } from '@/utils/constants/sla';
import { formatDuration, formatPercent } from '@/utils/helpers/format';
import {
  CheckCheck,
  Hourglass,
  PhoneCall,
  PhoneMissed,
  Timer,
} from 'lucide-react';

// Single metric tile: icon, label with info, value and footer line.
const StatCard = ({
  icon: Icon,
  label,
  value,
  footer,
  info,
}: StatCardProps) => (
  <div className='bg-card shadow-card flex min-w-0 items-center gap-3.5 rounded-[16px] border px-4 py-3.5'>
    <span className='bg-brand grid size-10 shrink-0 place-items-center rounded-full text-white shadow-[0_4px_12px_-4px_#702dff80]'>
      <Icon className='size-4' aria-hidden />
    </span>
    <div className='min-w-0'>
      <div className='flex items-center gap-1.5'>
        <p className='text-subtle-foreground truncate text-xs font-medium'>
          {label}
        </p>
        <InfoTip content={info} />
      </div>
      <p className='text-xl leading-tight font-semibold tabular-nums'>
        {value}
      </p>
      <p className='text-muted-foreground truncate text-[11px]'>{footer}</p>
    </div>
  </div>
);

// Row of key metric tiles for the run.
export const StatCards = ({ snapshot }: { snapshot: RunSnapshot }) => {
  const { stats, waiting, clockMs } = snapshot;
  const resolved = stats.answered + stats.abandoned;
  // Answered calls that have ended; the stats contract has no completed count of its own
  const completed = stats.answered - stats.in_progress;
  const longestWait =
    clockMs !== null && waiting[0]?.queuedAtMs != null
      ? clockMs - waiting[0].queuedAtMs
      : null;

  return (
    <section
      aria-label='Key metrics'
      className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5'
    >
      <StatCard
        icon={Hourglass}
        label='Callers waiting'
        value={<AnimatedNumber value={stats.waiting} />}
        info={{
          title: 'Callers waiting',
          summary: 'Callers in the queue who have not been answered yet.',
          note: 'The longest wait turns red once it passes the 20 second target.',
        }}
        footer={
          longestWait === null ? (
            'No one is waiting'
          ) : (
            <>
              Longest wait{' '}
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
        label='Calls in progress'
        value={<AnimatedNumber value={stats.in_progress} />}
        footer={`${stats.answered} answered so far`}
        info={{
          title: 'Calls in progress',
          summary: 'Calls an agent has answered that have not ended yet.',
          items: [
            {
              term: 'Answered so far',
              text: 'Every call answered in this run, including ones that have finished.',
            },
          ],
        }}
      />
      <StatCard
        icon={CheckCheck}
        label='Completed calls'
        value={<AnimatedNumber value={completed} />}
        footer={`${formatPercent(resolved ? (completed / resolved) * 100 : 0)} of ${resolved} handled calls`}
        info={{
          title: 'Completed calls',
          summary: 'Calls an agent answered that have since ended.',
          items: [
            {
              term: 'Handled calls',
              text: 'Calls that were answered or abandoned. Callers still waiting are not counted yet.',
            },
          ],
        }}
      />
      <StatCard
        icon={PhoneMissed}
        label='Abandoned calls'
        value={<AnimatedNumber value={stats.abandoned} />}
        footer={`${formatPercent(resolved ? (stats.abandoned / resolved) * 100 : 0)} of ${resolved} handled calls`}
        info={{
          title: 'Abandoned calls',
          summary: 'Callers who hung up before an agent answered.',
          items: [
            {
              term: 'Handled calls',
              text: 'Calls that were answered or abandoned. Callers still waiting are not counted yet.',
            },
          ],
        }}
      />
      <StatCard
        icon={Timer}
        label='Average wait time'
        value={
          <AnimatedNumber
            value={stats.avg_wait_seconds * 1000}
            format={formatDuration}
          />
        }
        footer='On hold before an answer'
        info={{
          title: 'Average wait time',
          summary:
            'How long callers held, on average, before an agent picked up.',
          note: 'Only answered calls count. Callers still waiting, or who hung up, are left out.',
        }}
      />
    </section>
  );
};

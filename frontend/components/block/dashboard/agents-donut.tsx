import { AgentStatus, AgentView } from '@/@types/api';
import { cn } from '@/lib/utils';
import { AGENT_STATUS, AGENT_STATUS_ORDER } from './status-badge';

const SIZE = 240;
const STROKE = 12;
const RING_GAP = 8;

/** One concentric arc per status, like the template's "Users by software". */
const Ring = ({
  index,
  fraction,
  color,
}: {
  index: number;
  fraction: number;
  color: string;
}) => {
  const radius = SIZE / 2 - STROKE / 2 - index * (STROKE + RING_GAP);
  const circumference = 2 * Math.PI * radius;
  return (
    <g>
      <circle
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={radius}
        fill='none'
        stroke='var(--surface-track)'
        strokeWidth={STROKE}
      />
      {fraction > 0 && (
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          fill='none'
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap='round'
          strokeDasharray={`${Math.max(fraction * circumference, 0.01)} ${circumference}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      )}
    </g>
  );
};

export const AgentsDonut = ({ agents }: { agents: AgentView[] }) => {
  const counted = agents.filter((a) => a.status);
  const total = counted.length;
  const count = (status: AgentStatus) =>
    counted.filter((a) => a.status === status).length;
  const unknown = agents.length - total;

  return (
    <section
      aria-label='Agents by status'
      className='bg-card text-card-foreground flex min-w-0 flex-col gap-6 rounded-2xl p-5 sm:p-[30px]'
    >
      <header className='flex items-center justify-between gap-3'>
        <h2 className='text-base font-medium'>Agents by status</h2>
        {unknown > 0 && (
          <span className='bg-surface-raised text-subtle-foreground rounded-full px-3 py-2 text-xs'>
            +{unknown} without status
          </span>
        )}
      </header>

      <div className='relative mx-auto' style={{ width: SIZE, height: SIZE }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className='size-full'
          role='img'
          aria-label={AGENT_STATUS_ORDER.map(
            (s) => `${AGENT_STATUS[s].label} ${count(s)}`
          ).join(', ')}
        >
          {AGENT_STATUS_ORDER.map((status, index) => (
            <Ring
              key={status}
              index={index}
              fraction={total ? count(status) / total : 0}
              color={AGENT_STATUS[status].stroke}
            />
          ))}
        </svg>
        <div className='absolute inset-0 grid place-items-center text-center'>
          <div>
            <div className='text-3xl font-medium tabular-nums'>{total}</div>
            <div className='text-muted-foreground text-xs'>
              reporting agents
            </div>
          </div>
        </div>
      </div>

      <ul className='grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4'>
        {AGENT_STATUS_ORDER.map((status) => (
          <li key={status} className='space-y-1'>
            <div className='text-2xl font-medium tabular-nums'>
              {count(status)}
            </div>
            <div className='text-subtle-foreground flex items-center gap-1 text-xs'>
              <span
                className={cn('size-1.5 rounded-full', AGENT_STATUS[status].bg)}
                aria-hidden
              />
              {AGENT_STATUS[status].label}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

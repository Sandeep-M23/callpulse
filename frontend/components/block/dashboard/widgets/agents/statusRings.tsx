import { StatusRingsProps } from '@/@types/components/block/dashboard.types';
import {
  AGENT_STATUS,
  AGENT_STATUS_ORDER,
  RING_SIZE,
  RING_STROKE,
} from '@/utils/constants/agents';
import { TONES } from '@/utils/constants/tones';
import { ringRadius } from '@/utils/helpers/agents';

// Centre point of the ring SVG.
const CENTER = RING_SIZE / 2;

// Nested rings, one per agent status, filled by its share of agents.
export const StatusRings = ({ counts, total }: StatusRingsProps) => (
  <svg
    viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
    className='size-full'
    role='img'
    aria-label={AGENT_STATUS_ORDER.map(
      (s) => `${AGENT_STATUS[s].label} ${counts[s]}`
    ).join(', ')}
  >
    {AGENT_STATUS_ORDER.map((status, index) => {
      const radius = ringRadius(index);
      const circumference = 2 * Math.PI * radius;
      const fraction = total ? counts[status] / total : 0;
      return (
        <g key={status}>
          <circle
            cx={CENTER}
            cy={CENTER}
            r={radius}
            fill='none'
            stroke='var(--surface-track)'
            strokeWidth={RING_STROKE}
          />
          {fraction > 0 && (
            <circle
              cx={CENTER}
              cy={CENTER}
              r={radius}
              fill='none'
              stroke={TONES[AGENT_STATUS[status].tone].stroke}
              strokeWidth={RING_STROKE}
              strokeLinecap='round'
              strokeDasharray={`${fraction * circumference} ${circumference}`}
              transform={`rotate(-90 ${CENTER} ${CENTER})`}
              className='transition-[stroke-dasharray] duration-500 ease-out'
            />
          )}
        </g>
      );
    })}
  </svg>
);

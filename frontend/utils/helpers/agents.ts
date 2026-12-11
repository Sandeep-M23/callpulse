import { AgentStatus, AgentView } from '@/@types/api/runs.types';
import {
  AGENT_STATUS_ORDER,
  RING_GAP,
  RING_SIZE,
  RING_STROKE,
} from '@/utils/constants/agents';

// Number of agents in each status.
export const countAgentsByStatus = (agents: AgentView[]) =>
  Object.fromEntries(
    AGENT_STATUS_ORDER.map((status) => [
      status,
      agents.filter((a) => a.status === status).length,
    ])
  ) as Record<AgentStatus, number>;

// Radius of the nth ring in the nested agent status rings.
export const ringRadius = (index: number) =>
  RING_SIZE / 2 - RING_STROKE / 2 - index * (RING_STROKE + RING_GAP);

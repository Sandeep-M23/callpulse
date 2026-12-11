import { AgentState, CallState, Stats } from '../interfaces/projection';
import { SLA_THRESHOLD_MS } from '../utils/constants/stats';
import { AGENT_STATUSES } from '../utils/constants/webhook';
import {
  isAbandoned,
  isAnswered,
  isEnded,
  waitMs,
} from '../utils/helpers/calls';
import { round1 } from '../utils/helpers/number';

// The stats contract; SLA is compared on integer ms before any rounding
export const computeStats = (
  calls: CallState[],
  agents: AgentState[]
): Stats => {
  let answered = 0;
  let abandoned = 0;
  let inProgress = 0;
  let waiting = 0;
  let timedCalls = 0;
  let totalWaitMs = 0;
  let withinSla = 0;

  // Count calls by state; a call with no call.queued has no wait, so it is left out of the average but stays outside the SLA
  for (const call of calls) {
    if (isAnswered(call)) {
      answered++;
      if (!isEnded(call)) inProgress++;
      const wait = waitMs(call);
      if (wait !== null) {
        timedCalls++;
        totalWaitMs += wait;
        if (wait <= SLA_THRESHOLD_MS) withinSla++;
      }
    } else if (!isEnded(call)) {
      waiting++;
    }
    if (isAbandoned(call)) abandoned++;
  }

  // Count agents by status, skipping agents that never sent one
  const agentCounts = Object.fromEntries(
    AGENT_STATUSES.map(s => [s, 0])
  ) as Stats['agents'];
  for (const agent of agents) {
    if (agent.status) agentCounts[agent.status]++;
  }

  // SLA is out of answered plus abandoned calls
  const offered = answered + abandoned;
  return {
    total_calls: calls.length,
    answered,
    abandoned,
    in_progress: inProgress,
    waiting,
    avg_wait_seconds: timedCalls ? round1(totalWaitMs / timedCalls / 1000) : 0,
    sla_percent: offered ? round1((withinSla * 100) / offered) : 0,
    agents: agentCounts,
  };
};

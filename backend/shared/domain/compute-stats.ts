import { AgentState, CallState, Stats } from '../interfaces/projection';
import { AGENT_STATUSES } from '../utils/constants/webhook';
import { isAbandoned, isAnswered, isEnded, waitMs } from './merge-call';

export const SLA_THRESHOLD_MS = 20_000;

const round1 = (value: number) => Math.round(value * 10) / 10;

/**
 * The stats contract. The SLA comparison runs on integer milliseconds before
 * any rounding, so 20.000 s is inside and 20.001 s is outside.
 */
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

  for (const call of calls) {
    if (isAnswered(call)) {
      answered++;
      if (!isEnded(call)) inProgress++;
      // A call with no call.queued has no wait: excluded from the average,
      // and counted as outside the SLA (it stays in the denominator).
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

  const agentCounts = Object.fromEntries(
    AGENT_STATUSES.map(s => [s, 0])
  ) as Stats['agents'];
  for (const agent of agents) {
    if (agent.status) agentCounts[agent.status]++;
  }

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

import { AgentState, ProjectableEvent } from '../interfaces/projection';
import { AgentStatus } from '../interfaces/webhook-event';
import { EVENT_TYPES } from '../utils/constants/webhook';
import { isAfter } from './fact-order';

export const emptyAgent = (agentId: string, atMs: number): AgentState => ({
  agentId,
  name: null,
  status: null,
  statusAtMs: null,
  statusEventId: null,
  firstSeenMs: atMs,
});

/**
 * Folds one event into an agent. Only agent.status_changed sets a status,
 * and the latest (occurred_at, event_id) wins. Call events just record that
 * the agent exists, so an agent that never announces itself stays
 * status-less and is excluded from stats.
 */
export const mergeAgent = (
  current: AgentState | null,
  event: ProjectableEvent
): AgentState => {
  const agentId = event.agentId as string;
  const at = event.occurredAtMs;
  const next: AgentState = { ...(current ?? emptyAgent(agentId, at)) };
  next.firstSeenMs = Math.min(next.firstSeenMs, at);

  if (
    event.type === EVENT_TYPES.AGENT_STATUS_CHANGED &&
    isAfter(at, event.eventId, next.statusAtMs, next.statusEventId)
  ) {
    next.status = event.data.status as AgentStatus;
    next.statusAtMs = at;
    next.statusEventId = event.eventId;
    if (typeof event.data.name === 'string') next.name = event.data.name;
  }

  return next;
};

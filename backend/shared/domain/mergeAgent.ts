import { AgentState, ProjectableEvent } from '../interfaces/projection';
import { AgentStatus } from '../interfaces/webhookEvent';
import { EVENT_TYPES } from '../utils/constants/webhook';
import { isAfter } from '../utils/helpers/factOrder';

// A newly seen agent with no status yet
export const emptyAgent = (agentId: string, atMs: number): AgentState => ({
  agentId,
  name: null,
  status: null,
  statusAtMs: null,
  statusEventId: null,
  firstSeenMs: atMs,
});

// Folds one event into an agent; only agent.status_changed sets status, latest (occurred_at, event_id) wins
export const mergeAgent = (
  current: AgentState | null,
  event: ProjectableEvent
): AgentState => {
  const agentId = event.agentId as string;
  const at = event.occurredAtMs;
  const next: AgentState = { ...(current ?? emptyAgent(agentId, at)) };
  next.firstSeenMs = Math.min(next.firstSeenMs, at);

  // Call events only record that the agent exists, so an agent that never announces itself stays status-less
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

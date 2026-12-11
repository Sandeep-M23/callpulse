import {
  AgentState,
  CallState,
  EventRow,
  ProjectableEvent,
} from '../../interfaces/projection';
import { WebhookEventType } from '../../interfaces/webhookEvent';
import { isPlainObject } from './guards';
import { toNumber } from './number';

// Stored events row to the fields projection needs
export const toProjectable = (row: EventRow): ProjectableEvent => {
  const data = row.payload?.data;
  return {
    eventId: row.event_id,
    type: row.type as WebhookEventType,
    occurredAtMs: Number(row.occurred_at_ms),
    callId: row.call_id,
    agentId: row.agent_id,
    data: isPlainObject(data) ? data : {},
  };
};

// calls row to CallState
export const toCallState = (row: any): CallState => ({
  callId: row.call_id,
  queuedAtMs: toNumber(row.queued_at_ms),
  queuedEventId: row.queued_event_id,
  fromNumber: row.from_number,
  queue: row.queue,
  ringingAtMs: toNumber(row.ringing_at_ms),
  ringingAgentId: row.ringing_agent_id,
  answeredAtMs: toNumber(row.answered_at_ms),
  answeredEventId: row.answered_event_id,
  agentId: row.agent_id,
  endedAtMs: toNumber(row.ended_at_ms),
  endedEventId: row.ended_event_id,
  endReason: row.end_reason,
  lastEventMs: Number(row.last_event_ms),
});

// agents row to AgentState
export const toAgentState = (row: any): AgentState => ({
  agentId: row.agent_id,
  name: row.name,
  status: row.status,
  statusAtMs: toNumber(row.status_at_ms),
  statusEventId: row.status_event_id,
  firstSeenMs: Number(row.first_seen_ms),
});

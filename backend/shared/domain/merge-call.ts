import {
  CallOutcome,
  CallState,
  ProjectableEvent,
} from '../interfaces/projection';
import { EndReason } from '../interfaces/webhook-event';
import { EVENT_TYPES } from '../utils/constants/webhook';
import { isBefore } from './fact-order';

export const emptyCall = (callId: string, atMs: number): CallState => ({
  callId,
  queuedAtMs: null,
  queuedEventId: null,
  fromNumber: null,
  queue: null,
  ringingAtMs: null,
  ringingAgentId: null,
  answeredAtMs: null,
  answeredEventId: null,
  agentId: null,
  endedAtMs: null,
  endedEventId: null,
  endReason: null,
  lastEventMs: atMs,
});

/**
 * Folds one event into a call. Each event type owns its own fact and the
 * earliest (occurred_at, event_id) wins, so the result is the same for any
 * arrival order and re-applying an event changes nothing. Ringing is display
 * only and never changes the call's state.
 */
export const mergeCall = (
  current: CallState | null,
  event: ProjectableEvent
): CallState => {
  const callId = event.callId as string;
  const at = event.occurredAtMs;
  const next: CallState = { ...(current ?? emptyCall(callId, at)) };
  next.lastEventMs = Math.max(next.lastEventMs, at);

  switch (event.type) {
    case EVENT_TYPES.CALL_QUEUED:
      if (isBefore(at, event.eventId, next.queuedAtMs, next.queuedEventId)) {
        next.queuedAtMs = at;
        next.queuedEventId = event.eventId;
        next.fromNumber = (event.data.from as string) ?? null;
        next.queue = (event.data.queue as string) ?? null;
      }
      break;
    case EVENT_TYPES.CALL_RINGING:
      // No event id column for ringing; ties break on agent id instead.
      if (
        isBefore(
          at,
          event.agentId as string,
          next.ringingAtMs,
          next.ringingAgentId
        )
      ) {
        next.ringingAtMs = at;
        next.ringingAgentId = event.agentId;
      }
      break;
    case EVENT_TYPES.CALL_ANSWERED:
      if (
        isBefore(at, event.eventId, next.answeredAtMs, next.answeredEventId)
      ) {
        next.answeredAtMs = at;
        next.answeredEventId = event.eventId;
        next.agentId = event.agentId;
      }
      break;
    case EVENT_TYPES.CALL_ENDED:
      if (isBefore(at, event.eventId, next.endedAtMs, next.endedEventId)) {
        next.endedAtMs = at;
        next.endedEventId = event.eventId;
        next.endReason = event.data.reason as EndReason;
      }
      break;
  }

  return next;
};

export const isAnswered = (call: CallState) => call.answeredAtMs !== null;
export const isEnded = (call: CallState) => call.endedAtMs !== null;

/** Abandoned means the caller hung up before any answer. */
export const isAbandoned = (call: CallState) =>
  call.endReason === 'abandoned' && !isAnswered(call);

/** Wait in ms, or null when either fact is missing (e.g. no call.queued). */
export const waitMs = (call: CallState): number | null =>
  call.queuedAtMs !== null && call.answeredAtMs !== null
    ? call.answeredAtMs - call.queuedAtMs
    : null;

export const callOutcome = (call: CallState): CallOutcome => {
  if (isAnswered(call)) return isEnded(call) ? 'completed' : 'in_progress';
  if (!isEnded(call)) return 'waiting';
  return call.endReason === 'abandoned' ? 'abandoned' : 'anomaly';
};

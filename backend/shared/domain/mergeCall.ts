import { CallState, ProjectableEvent } from '../interfaces/projection';
import { EndReason } from '../interfaces/webhookEvent';
import { EVENT_TYPES } from '../utils/constants/webhook';
import { isBefore } from '../utils/helpers/factOrder';

// A newly seen call with no facts yet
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

// Folds one event into a call; each type owns one fact and the earliest wins, so any arrival order gives the same result
export const mergeCall = (
  current: CallState | null,
  event: ProjectableEvent
): CallState => {
  const callId = event.callId as string;
  const at = event.occurredAtMs;
  const next: CallState = { ...(current ?? emptyCall(callId, at)) };
  next.lastEventMs = Math.max(next.lastEventMs, at);

  switch (event.type) {
    // Queued: when, from which number, into which queue
    case EVENT_TYPES.CALL_QUEUED:
      if (isBefore(at, event.eventId, next.queuedAtMs, next.queuedEventId)) {
        next.queuedAtMs = at;
        next.queuedEventId = event.eventId;
        next.fromNumber = (event.data.from as string) ?? null;
        next.queue = (event.data.queue as string) ?? null;
      }
      break;

    // Ringing is display only; it has no event id column, so ties break on agent id
    case EVENT_TYPES.CALL_RINGING:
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

    // Answered: when and by which agent
    case EVENT_TYPES.CALL_ANSWERED:
      if (
        isBefore(at, event.eventId, next.answeredAtMs, next.answeredEventId)
      ) {
        next.answeredAtMs = at;
        next.answeredEventId = event.eventId;
        next.agentId = event.agentId;
      }
      break;

    // Ended: when and why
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

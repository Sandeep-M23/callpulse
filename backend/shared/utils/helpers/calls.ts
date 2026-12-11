import { CallOutcome, CallState } from '../../interfaces/projection';

// The call has been answered
export const isAnswered = (call: CallState) => call.answeredAtMs !== null;

// The call has ended
export const isEnded = (call: CallState) => call.endedAtMs !== null;

// The caller hung up before any answer
export const isAbandoned = (call: CallState) =>
  call.endReason === 'abandoned' && !isAnswered(call);

// Wait in ms, or null when queued or answered time is missing
export const waitMs = (call: CallState): number | null =>
  call.queuedAtMs !== null && call.answeredAtMs !== null
    ? call.answeredAtMs - call.queuedAtMs
    : null;

// Where the call stands; ended without answer or abandon reason is an anomaly
export const callOutcome = (call: CallState): CallOutcome => {
  if (isAnswered(call)) return isEnded(call) ? 'completed' : 'in_progress';
  if (!isEnded(call)) return 'waiting';
  return call.endReason === 'abandoned' ? 'abandoned' : 'anomaly';
};

// First moment the call is known to exist
export const callStartMs = (call: CallState) =>
  call.queuedAtMs ?? call.answeredAtMs ?? call.endedAtMs ?? call.lastEventMs;

// Queued but neither answered nor ended at time t
export const isWaitingAt = (call: CallState, t: number) =>
  call.queuedAtMs !== null &&
  call.queuedAtMs <= t &&
  (call.answeredAtMs === null || call.answeredAtMs > t) &&
  (call.endedAtMs === null || call.endedAtMs > t);

// Answered and not yet ended at time t
export const isInProgressAt = (call: CallState, t: number) =>
  call.answeredAtMs !== null &&
  call.answeredAtMs <= t &&
  (call.endedAtMs === null || call.endedAtMs > t);

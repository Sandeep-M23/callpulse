import { CallState } from '../interfaces/projection';

export interface TimelinePoint {
  /** Bucket end on the run's simulated clock. */
  atMs: number;
  waiting: number;
  inProgress: number;
}

const MAX_POINTS = 60;
const MIN_BUCKET_MS = 5_000;

/** First moment the call is known to exist. */
const startOf = (call: CallState) =>
  call.queuedAtMs ?? call.answeredAtMs ?? call.endedAtMs ?? call.lastEventMs;

const isWaitingAt = (call: CallState, t: number) =>
  call.queuedAtMs !== null &&
  call.queuedAtMs <= t &&
  (call.answeredAtMs === null || call.answeredAtMs > t) &&
  (call.endedAtMs === null || call.endedAtMs > t);

const isInProgressAt = (call: CallState, t: number) =>
  call.answeredAtMs !== null &&
  call.answeredAtMs <= t &&
  (call.endedAtMs === null || call.endedAtMs > t);

/**
 * Queue depth and calls in progress over the run's simulated time, derived
 * from the call facts (so it survives reloads and out-of-order arrival).
 * At most 60 points; buckets are whole multiples of 5 s.
 */
export const buildTimeline = (
  calls: CallState[],
  clockMs: number | null
): TimelinePoint[] => {
  if (!calls.length || clockMs === null) return [];

  const start = Math.min(...calls.map(startOf));
  const span = Math.max(clockMs - start, 0);
  const bucketMs = Math.max(
    MIN_BUCKET_MS,
    Math.ceil(span / MAX_POINTS / MIN_BUCKET_MS) * MIN_BUCKET_MS
  );

  const points: TimelinePoint[] = [];
  for (let t = start; ; t += bucketMs) {
    const at = Math.min(t, clockMs);
    points.push({
      atMs: at,
      waiting: calls.filter(call => isWaitingAt(call, at)).length,
      inProgress: calls.filter(call => isInProgressAt(call, at)).length,
    });
    if (at >= clockMs) break;
  }
  return points;
};

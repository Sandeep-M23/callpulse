import { CallState } from '../interfaces/projection';
import { TimelinePoint } from '../interfaces/snapshot';
import {
  TIMELINE_MAX_POINTS,
  TIMELINE_MIN_BUCKET_MS,
} from '../utils/constants/stats';
import {
  callStartMs,
  isInProgressAt,
  isWaitingAt,
} from '../utils/helpers/calls';

// Queue depth and calls in progress over the run's simulated time, derived from call facts so it survives reloads
export const buildTimeline = (
  calls: CallState[],
  clockMs: number | null
): TimelinePoint[] => {
  if (!calls.length || clockMs === null) return [];

  // Bucket size: whole multiples of 5 s, wide enough for at most 60 points
  const start = Math.min(...calls.map(callStartMs));
  const span = Math.max(clockMs - start, 0);
  const bucketMs = Math.max(
    TIMELINE_MIN_BUCKET_MS,
    Math.ceil(span / TIMELINE_MAX_POINTS / TIMELINE_MIN_BUCKET_MS) *
      TIMELINE_MIN_BUCKET_MS
  );

  // Sample every bucket, always ending exactly on the run clock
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

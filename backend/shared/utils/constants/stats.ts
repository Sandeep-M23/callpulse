// A call answered within this wait counts towards the SLA (20.000 s in, 20.001 s out)
export const SLA_THRESHOLD_MS = 20_000;

// Most points the activity timeline returns
export const TIMELINE_MAX_POINTS = 60;

// Timeline buckets are whole multiples of this
export const TIMELINE_MIN_BUCKET_MS = 5_000;

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000';

/** Tenant the dashboard reads. The vendor contract posts to the default one. */
export const ACCOUNT_ID = process.env.NEXT_PUBLIC_ACCOUNT_ID || 'default';

export const API = {
  HEALTH: '/health',
  STATS: '/api/stats',
  RUNS: '/api/runs',
  RUN_SNAPSHOT: (runId: string) =>
    `/api/runs/${encodeURIComponent(runId)}/snapshot`,
  RUN_STREAM: (runId: string) =>
    `/api/runs/${encodeURIComponent(runId)}/stream`,
} as const;

export const QUERY_KEYS = {
  RUNS: ['runs'] as const,
  SNAPSHOT: (runId: string) => ['snapshot', runId] as const,
};

export const RUNS_REFETCH_MS = 5_000;
export const POLL_FALLBACK_MS = 3_000;
/** Consecutive stream failures before falling back to polling. */
export const STREAM_FAILURES_BEFORE_POLLING = 3;

// Backend base URL, from env or local default.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000';

// Account whose runs the dashboard shows.
export const ACCOUNT_ID = process.env.NEXT_PUBLIC_ACCOUNT_ID || 'default';

// Backend endpoint paths.
export const API = {
  HEALTH: '/health',
  STATS: '/api/stats',
  RUNS: '/api/runs',
  RUNS_STREAM: '/api/runs/stream',
  RUN_SNAPSHOT: (runId: string) =>
    `/api/runs/${encodeURIComponent(runId)}/snapshot`,
  RUN_STREAM: (runId: string) =>
    `/api/runs/${encodeURIComponent(runId)}/stream`,
  RUN_ASSISTANT: (runId: string) =>
    `/api/runs/${encodeURIComponent(runId)}/assistant`,
} as const;

// React Query cache keys.
export const QUERY_KEYS = {
  RUNS: ['runs'] as const,
  SNAPSHOT: (runId: string) => ['snapshot', runId] as const,
};

// Run list polling interval when the live run list stream is down.
export const RUNS_REFETCH_MS = 5_000;

// Snapshot polling interval when the live stream is down.
export const POLL_FALLBACK_MS = 3_000;

// Stream failures in a row before falling back to polling.
export const STREAM_FAILURES_BEFORE_POLLING = 3;

// Delay before reopening a closed live stream.
export const STREAM_REOPEN_MS = 2_000;

export const SIMULATOR_COMMAND = `node simulator/sim.mjs \\
  --url ${API_BASE_URL}/webhooks/calls \\
  --secret <WEBHOOK_SECRET> --pack all --rate 3`;

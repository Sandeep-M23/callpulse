/** "1m 05s", "12.0s", "–" for unknown. */
export const formatDuration = (ms: number | null | undefined): string => {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '–';
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}m ${String(rest).padStart(2, '0')}s`;
};

/** Simulated wall time of the run, e.g. "23:51:30". */
export const formatClock = (ms: number | null | undefined): string =>
  ms === null || ms === undefined
    ? '–'
    : new Date(ms).toISOString().slice(11, 19);

/** Drops the run prefix the simulator puts on ids: "run-x-c12" → "c12". */
export const shortId = (
  id: string | null | undefined,
  runId: string
): string => {
  if (!id) return '–';
  return id.startsWith(`${runId}-`) ? id.slice(runId.length + 1) : id;
};

export const formatPercent = (value: number) => `${value.toFixed(1)}%`;

export const timeAgo = (iso: string, nowMs: number): string => {
  const seconds = Math.round((nowMs - Date.parse(iso)) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
};

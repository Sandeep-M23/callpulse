/** "1m 05s", "12.0s", "–" for unknown. */
export const formatDuration = (ms: number | null | undefined): string => {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '–';
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}m ${String(rest).padStart(2, '0')}s`;
};

/** Time since the run started, on round units: "0s", "45s", "1m 30s", "2m", "1h 05m". */
export const formatElapsed = (ms: number): string => {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total}s`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return seconds
    ? `${minutes}m ${String(seconds).padStart(2, '0')}s`
    : `${minutes}m`;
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

/** Simulator ids end in a letter and a number: "…-c12" → 12, "…-a3" → 3. */
const idNumber = (id: string, runId: string) =>
  shortId(id, runId).match(/(\d+)$/)?.[1] ?? null;

/** "run-x-c12" → "Call 12". */
export const callLabel = (callId: string, runId: string): string => {
  const n = idNumber(callId, runId);
  return n ? `Call ${n}` : shortId(callId, runId);
};

/** Agent name from the roster, else "Agent 3" from the id. */
export const agentLabel = (
  agentId: string,
  runId: string,
  names: Map<string, string | null>
): string => {
  const name = names.get(agentId);
  if (name) return name;
  const n = idNumber(agentId, runId);
  return n ? `Agent ${n}` : shortId(agentId, runId);
};

/** "+15550100003" → "+1 555-010-0003"; other formats pass through. */
export const formatPhone = (raw: string): string => {
  const us = raw.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  return us ? `+1 ${us[1]}-${us[2]}-${us[3]}` : raw;
};

export const formatPercent = (value: number) => `${value.toFixed(1)}%`;

export const timeAgo = (iso: string, nowMs: number): string => {
  const seconds = Math.round((nowMs - Date.parse(iso)) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
};

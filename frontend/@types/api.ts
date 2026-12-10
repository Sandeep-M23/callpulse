// Mirrors backend/shared/interfaces/{projection,snapshot}.ts.

export type AgentStatus = 'available' | 'on_call' | 'break' | 'offline';
export type RecentOutcome =
  'in_progress' | 'completed' | 'abandoned' | 'anomaly';

export interface Stats {
  total_calls: number;
  answered: number;
  abandoned: number;
  in_progress: number;
  waiting: number;
  avg_wait_seconds: number;
  sla_percent: number;
  agents: Record<AgentStatus, number>;
}

export interface RunSummary {
  runId: string;
  eventCount: number;
  version: number;
  clockMs: number;
  firstSeenAt: string;
  lastEventAt: string;
}

export interface WaitingCall {
  callId: string;
  from: string | null;
  queue: string | null;
  queuedAtMs: number | null;
  ringingAgentId: string | null;
}

export interface AgentView {
  agentId: string;
  name: string | null;
  status: AgentStatus | null;
  statusAtMs: number | null;
}

export interface RecentCall {
  callId: string;
  outcome: RecentOutcome;
  waitMs: number | null;
  agentId: string | null;
  lastEventMs: number;
}

export interface TimelinePoint {
  atMs: number;
  waiting: number;
  inProgress: number;
}

export interface RunSnapshot {
  accountId: string;
  runId: string;
  exists: boolean;
  version: number;
  eventCount: number;
  clockMs: number | null;
  stats: Stats;
  waiting: WaitingCall[];
  agents: AgentView[];
  recent: RecentCall[];
  timeline: TimelinePoint[];
  delivery: {
    accepted: number;
    duplicate: number;
    ignored: number;
    rejectedInvalid: number;
    rejectedSignatureLastHour: number;
  };
  pipeline: {
    pending: number;
    quarantined: number;
    oldestPendingAgeMs: number | null;
  };
  generatedAt: string;
}

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

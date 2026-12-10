import { AgentStatus, EndReason, WebhookEventType } from './webhook-event';

/** The fields projection needs, whether from a parsed body or an events row. */
export interface ProjectableEvent {
  eventId: string;
  type: WebhookEventType;
  occurredAtMs: number;
  callId: string | null;
  agentId: string | null;
  data: Record<string, unknown>;
}

/** Current facts about one call (one calls row, without the tenant keys). */
export interface CallState {
  callId: string;
  queuedAtMs: number | null;
  queuedEventId: string | null;
  fromNumber: string | null;
  queue: string | null;
  ringingAtMs: number | null;
  ringingAgentId: string | null;
  answeredAtMs: number | null;
  answeredEventId: string | null;
  agentId: string | null;
  endedAtMs: number | null;
  endedEventId: string | null;
  endReason: EndReason | null;
  lastEventMs: number;
}

export interface AgentState {
  agentId: string;
  name: string | null;
  status: AgentStatus | null;
  statusAtMs: number | null;
  statusEventId: string | null;
  firstSeenMs: number;
}

export type CallOutcome =
  'waiting' | 'in_progress' | 'completed' | 'abandoned' | 'anomaly';

/** The stats contract, exactly as GET /api/stats returns it. */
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

import { AgentStatus, EndReason, WebhookEventType } from './webhookEvent';
import { RunRef } from './liveBus';

// The fields projection needs, from a parsed body or an events row
export interface ProjectableEvent {
  eventId: string;
  type: WebhookEventType;
  occurredAtMs: number;
  callId: string | null;
  agentId: string | null;
  data: Record<string, unknown>;
}

// Current facts about one call (one calls row without the tenant keys)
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

// Current facts about one agent (one agents row without the tenant keys)
export interface AgentState {
  agentId: string;
  name: string | null;
  status: AgentStatus | null;
  statusAtMs: number | null;
  statusEventId: string | null;
  firstSeenMs: number;
}

// Where a call stands, derived from its facts
export type CallOutcome =
  'waiting' | 'in_progress' | 'completed' | 'abandoned' | 'anomaly';

// The stats contract, exactly as GET /api/stats returns it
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

// A raw events row as Postgres returns it
export interface EventRow {
  id: string;
  account_id: string;
  run_id: string;
  event_id: string;
  type: string;
  occurred_at_ms: string;
  call_id: string | null;
  agent_id: string | null;
  payload: Record<string, unknown>;
  processed_at: Date | null;
  process_attempts: number;
}

// Result of one projection attempt
export type ProjectionResult =
  | { status: 'applied'; eventPk: number; run: RunRef }
  | { status: 'failed'; eventPk: number; retryInMs: number | null }
  | { status: 'skipped'; eventPk: number };

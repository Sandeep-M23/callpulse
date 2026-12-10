import { TimelinePoint } from '../domain/timeline';
import { CallOutcome, Stats } from './projection';
import { AgentStatus } from './webhook-event';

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
  /** Null when call.queued never arrived: no wait can be shown. */
  queuedAtMs: number | null;
  ringingAgentId: string | null;
}

export interface AgentView {
  agentId: string;
  name: string | null;
  /** Null: never sent a status event (shown as unknown, not counted). */
  status: AgentStatus | null;
  statusAtMs: number | null;
}

export interface RecentCall {
  callId: string;
  outcome: Exclude<CallOutcome, 'waiting'>;
  waitMs: number | null;
  agentId: string | null;
  lastEventMs: number;
}

export interface DeliveryHealth {
  accepted: number;
  duplicate: number;
  ignored: number;
  rejectedInvalid: number;
  /** Account-wide, last hour: forged or wrongly signed requests carry no run. */
  rejectedSignatureLastHour: number;
}

export interface PipelineHealth {
  pending: number;
  quarantined: number;
  oldestPendingAgeMs: number | null;
}

/**
 * The whole dashboard state for one run. Always sent complete, so a client
 * that missed messages is correct again after the next one.
 */
export interface RunSnapshot {
  accountId: string;
  runId: string;
  exists: boolean;
  /** Projected events applied; clients drop snapshots older than they hold. */
  version: number;
  /** Distinct events stored for the run. */
  eventCount: number;
  /** The run's "now": the latest occurred_at seen (simulated clock). */
  clockMs: number | null;
  stats: Stats;
  waiting: WaitingCall[];
  agents: AgentView[];
  recent: RecentCall[];
  /** Calls waiting and in progress over simulated time. */
  timeline: TimelinePoint[];
  delivery: DeliveryHealth;
  pipeline: PipelineHealth;
  generatedAt: string;
}

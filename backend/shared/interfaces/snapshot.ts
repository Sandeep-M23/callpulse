import { CallOutcome, Stats } from './projection';
import { AgentStatus } from './webhookEvent';

// One entry in the run list
export interface RunSummary {
  runId: string;
  eventCount: number;
  version: number;
  clockMs: number;
  firstSeenAt: string;
  lastEventAt: string;
}

// A call still in the queue
export interface WaitingCall {
  callId: string;
  from: string | null;
  queue: string | null;
  queuedAtMs: number | null;
  ringingAgentId: string | null;
}

// An agent as the dashboard shows it
export interface AgentView {
  agentId: string;
  name: string | null;
  status: AgentStatus | null;
  statusAtMs: number | null;
}

// A call that was answered or has ended
export interface RecentCall {
  callId: string;
  outcome: Exclude<CallOutcome, 'waiting'>;
  waitMs: number | null;
  agentId: string | null;
  lastEventMs: number;
}

// Webhook delivery counts by outcome
export interface DeliveryHealth {
  accepted: number;
  duplicate: number;
  ignored: number;
  rejectedInvalid: number;
  rejectedSignatureLastHour: number;
}

// Projection backlog for the run
export interface PipelineHealth {
  pending: number;
  quarantined: number;
  oldestPendingAgeMs: number | null;
}

// The whole dashboard state for one run, always sent complete so a client that missed messages recovers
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
  delivery: DeliveryHealth;
  pipeline: PipelineHealth;
  generatedAt: string;
}

// Queue depth and calls in progress at one moment
export interface TimelinePoint {
  atMs: number;
  waiting: number;
  inProgress: number;
}

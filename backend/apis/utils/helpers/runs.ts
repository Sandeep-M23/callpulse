import { AgentState, CallState } from '../../../shared/interfaces/projection';
import {
  AgentView,
  RecentCall,
  RunSummary,
  WaitingCall,
} from '../../../shared/interfaces/snapshot';
import { callOutcome, waitMs } from '../../../shared/utils/helpers/calls';
import { RunListRow } from '../../interfaces/services/runs';

// runs row to a run list entry
export const toRunSummary = (row: RunListRow): RunSummary => ({
  runId: row.run_id,
  eventCount: row.event_count,
  version: row.version,
  clockMs: Number(row.clock_ms),
  firstSeenAt: new Date(row.first_seen_at).toISOString(),
  lastEventAt: new Date(row.last_event_at).toISOString(),
});

// A queued call as the waiting list shows it
export const toWaitingCall = (call: CallState): WaitingCall => ({
  callId: call.callId,
  from: call.fromNumber,
  queue: call.queue,
  queuedAtMs: call.queuedAtMs,
  ringingAgentId: call.ringingAgentId,
});

// A finished or answered call as the recent list shows it
export const toRecentCall = (call: CallState): RecentCall => ({
  callId: call.callId,
  outcome: callOutcome(call) as RecentCall['outcome'],
  waitMs: waitMs(call),
  agentId: call.agentId,
  lastEventMs: call.lastEventMs,
});

// An agent as the dashboard shows it
export const toAgentView = (agent: AgentState): AgentView => ({
  agentId: agent.agentId,
  name: agent.name,
  status: agent.status,
  statusAtMs: agent.statusAtMs,
});

// Oldest queued first; calls without a queued time go last
export const byQueuedAt = (a: CallState, b: CallState) =>
  (a.queuedAtMs ?? Infinity) - (b.queuedAtMs ?? Infinity);

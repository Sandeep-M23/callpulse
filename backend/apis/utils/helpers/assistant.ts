import { AgentState, CallState } from '../../../shared/interfaces/projection';
import { callOutcome, waitMs } from '../../../shared/utils/helpers/calls';
import {
  AssistantLogRow,
  AssistantProblemRow,
  InteractionStep,
} from '../../interfaces/services/assistant';

// Epoch ms to ISO, keeping nulls
export const isoOrNull = (ms: number | null) =>
  ms === null ? null : new Date(ms).toISOString();

// A call as the assistant sees it
export const toAssistantCall = (call: CallState) => {
  const wait = waitMs(call);
  return {
    call_id: call.callId,
    outcome: callOutcome(call),
    from: call.fromNumber,
    queue: call.queue,
    queued_at: isoOrNull(call.queuedAtMs),
    answered_at: isoOrNull(call.answeredAtMs),
    ended_at: isoOrNull(call.endedAtMs),
    wait_seconds: wait === null ? null : wait / 1000,
    agent_id: call.agentId,
  };
};

// An agent as the assistant sees it, with the calls it answered
export const toAssistantAgent = (agent: AgentState, calls: CallState[]) => ({
  agent_id: agent.agentId,
  name: agent.name,
  status: agent.status ?? 'never reported a status',
  status_since: isoOrNull(agent.statusAtMs),
  calls_answered: calls.filter(call => call.agentId === agent.agentId).length,
});

// A webhook log row as the assistant sees it
export const toAssistantLog = (row: AssistantLogRow) => ({
  received_at: new Date(row.received_at).toISOString(),
  outcome: row.outcome,
  http_status: row.http_status,
  reason: row.reason,
  event_id: row.event_id,
  event_type: row.event_type,
  call_id: row.call_id,
  agent_id: row.agent_id,
  occurred_at:
    row.occurred_at_ms === null ? null : isoOrNull(Number(row.occurred_at_ms)),
});

// Non-accepted deliveries grouped by outcome, then by the call or agent they were about, with counts
export const toProblemSummary = (rows: AssistantProblemRow[]) => {
  const summary: Record<
    string,
    {
      calls: Record<string, number>;
      agents: Record<string, number>;
      unlinked: number;
    }
  > = {};
  for (const row of rows) {
    const entry = (summary[row.outcome] ??= {
      calls: {},
      agents: {},
      unlinked: 0,
    });
    const n = Number(row.n);
    if (row.call_id) entry.calls[row.call_id] = n;
    else if (row.agent_id) entry.agents[row.agent_id] = n;
    else entry.unlinked += n;
  }
  return summary;
};

// The text of the model's output steps, ignoring thoughts and tool calls
export const textOf = (steps: InteractionStep[]) =>
  steps
    .filter(step => step.type === 'model_output')
    .flatMap(step => step.content ?? [])
    .map(item => item.text ?? '')
    .join('')
    .trim();

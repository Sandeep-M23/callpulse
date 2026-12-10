import { QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../../config/db';
import { RunRef } from '../../interfaces/live-bus';
import {
  AgentState,
  CallState,
  ProjectableEvent,
} from '../../interfaces/projection';
import { WebhookEventType } from '../../interfaces/webhook-event';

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

const toNumber = (value: string | number | null) =>
  value === null ? null : Number(value);

export const toProjectable = (row: EventRow): ProjectableEvent => {
  const data = row.payload?.data;
  return {
    eventId: row.event_id,
    type: row.type as WebhookEventType,
    occurredAtMs: Number(row.occurred_at_ms),
    callId: row.call_id,
    agentId: row.agent_id,
    data:
      typeof data === 'object' && data !== null && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {},
  };
};

const toCallState = (row: any): CallState => ({
  callId: row.call_id,
  queuedAtMs: toNumber(row.queued_at_ms),
  queuedEventId: row.queued_event_id,
  fromNumber: row.from_number,
  queue: row.queue,
  ringingAtMs: toNumber(row.ringing_at_ms),
  ringingAgentId: row.ringing_agent_id,
  answeredAtMs: toNumber(row.answered_at_ms),
  answeredEventId: row.answered_event_id,
  agentId: row.agent_id,
  endedAtMs: toNumber(row.ended_at_ms),
  endedEventId: row.ended_event_id,
  endReason: row.end_reason,
  lastEventMs: Number(row.last_event_ms),
});

const toAgentState = (row: any): AgentState => ({
  agentId: row.agent_id,
  name: row.name,
  status: row.status,
  statusAtMs: toNumber(row.status_at_ms),
  statusEventId: row.status_event_id,
  firstSeenMs: Number(row.first_seen_ms),
});

/** Ensures the call row exists, then returns it locked for this transaction. */
export const lockCall = async (
  run: RunRef,
  callId: string,
  atMs: number,
  transaction: Transaction
): Promise<CallState> => {
  const key = { ...run, callId };
  await sequelize.query(
    `INSERT INTO calls (account_id, run_id, call_id, last_event_ms)
     VALUES (:accountId, :runId, :callId, :atMs)
     ON CONFLICT DO NOTHING`,
    { replacements: { ...key, atMs }, transaction }
  );
  const [row] = await sequelize.query(
    `SELECT * FROM calls
     WHERE account_id = :accountId AND run_id = :runId AND call_id = :callId
     FOR UPDATE`,
    { replacements: key, type: QueryTypes.SELECT, transaction }
  );
  return toCallState(row);
};

export const saveCall = (
  run: RunRef,
  call: CallState,
  transaction: Transaction
) =>
  sequelize.query(
    `UPDATE calls SET
       queued_at_ms = :queuedAtMs, queued_event_id = :queuedEventId,
       from_number = :fromNumber, queue = :queue,
       ringing_at_ms = :ringingAtMs, ringing_agent_id = :ringingAgentId,
       answered_at_ms = :answeredAtMs, answered_event_id = :answeredEventId,
       agent_id = :agentId,
       ended_at_ms = :endedAtMs, ended_event_id = :endedEventId,
       end_reason = :endReason, last_event_ms = :lastEventMs,
       updated_at = now()
     WHERE account_id = :accountId AND run_id = :runId AND call_id = :callId`,
    { replacements: { ...run, ...call }, transaction }
  );

export const lockAgent = async (
  run: RunRef,
  agentId: string,
  atMs: number,
  transaction: Transaction
): Promise<AgentState> => {
  const key = { ...run, agentId };
  await sequelize.query(
    `INSERT INTO agents (account_id, run_id, agent_id, first_seen_ms)
     VALUES (:accountId, :runId, :agentId, :atMs)
     ON CONFLICT DO NOTHING`,
    { replacements: { ...key, atMs }, transaction }
  );
  const [row] = await sequelize.query(
    `SELECT * FROM agents
     WHERE account_id = :accountId AND run_id = :runId AND agent_id = :agentId
     FOR UPDATE`,
    { replacements: key, type: QueryTypes.SELECT, transaction }
  );
  return toAgentState(row);
};

export const saveAgent = (
  run: RunRef,
  agent: AgentState,
  transaction: Transaction
) =>
  sequelize.query(
    `UPDATE agents SET
       name = :name, status = :status, status_at_ms = :statusAtMs,
       status_event_id = :statusEventId, first_seen_ms = :firstSeenMs,
       updated_at = now()
     WHERE account_id = :accountId AND run_id = :runId AND agent_id = :agentId`,
    { replacements: { ...run, ...agent }, transaction }
  );

export const loadRunCalls = async (run: RunRef): Promise<CallState[]> =>
  (
    await sequelize.query(
      `SELECT * FROM calls WHERE account_id = :accountId AND run_id = :runId
       ORDER BY last_event_ms DESC`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    )
  ).map(toCallState);

export const loadRunAgents = async (run: RunRef): Promise<AgentState[]> =>
  (
    await sequelize.query(
      `SELECT * FROM agents WHERE account_id = :accountId AND run_id = :runId
       ORDER BY agent_id`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    )
  ).map(toAgentState);

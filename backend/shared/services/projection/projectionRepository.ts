import { QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../../config/db';
import { RunRef } from '../../interfaces/liveBus';
import { AgentState, CallState } from '../../interfaces/projection';
import { toAgentState, toCallState } from '../../utils/helpers/projection';

// Creates the call row if needed, then returns it locked for this transaction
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

// Writes a merged call back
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

// Creates the agent row if needed, then returns it locked for this transaction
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

// Writes a merged agent back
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

// Every call in a run, most recently active first
export const loadRunCalls = async (run: RunRef): Promise<CallState[]> =>
  (
    await sequelize.query(
      `SELECT * FROM calls WHERE account_id = :accountId AND run_id = :runId
       ORDER BY last_event_ms DESC`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    )
  ).map(toCallState);

// Every agent in a run, by id
export const loadRunAgents = async (run: RunRef): Promise<AgentState[]> =>
  (
    await sequelize.query(
      `SELECT * FROM agents WHERE account_id = :accountId AND run_id = :runId
       ORDER BY agent_id`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    )
  ).map(toAgentState);

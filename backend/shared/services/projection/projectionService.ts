import { QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../../config/db';
import { logger } from '../../config/logger';
import { mergeAgent } from '../../domain/mergeAgent';
import { mergeCall } from '../../domain/mergeCall';
import { RunRef } from '../../interfaces/liveBus';
import { EventRow, ProjectionResult } from '../../interfaces/projection';
import {
  MAX_PROJECTION_ATTEMPTS,
  RETRY_BASE_SECONDS,
} from '../../utils/constants/projection';
import {
  AGENT_EVENT_TYPES,
  CALL_EVENT_TYPES,
  EVENT_TYPES,
} from '../../utils/constants/webhook';
import { isDbUnavailable } from '../../utils/helpers/db';
import { errorMessage } from '../../utils/helpers/errors';
import { toProjectable } from '../../utils/helpers/projection';
import { liveBus } from '../liveBus';
import {
  lockAgent,
  lockCall,
  saveAgent,
  saveCall,
} from './projectionRepository';

// Applies one locked event; lock order is always event, call, agent, run, so projections never deadlock with each other or ingest
const projectLockedEvent = async (row: EventRow, transaction: Transaction) => {
  const run = { accountId: row.account_id, runId: row.run_id };
  const event = toProjectable(row);

  // Only call events and agent status changes can be projected
  if (
    !CALL_EVENT_TYPES.has(event.type) &&
    event.type !== EVENT_TYPES.AGENT_STATUS_CHANGED
  ) {
    throw new Error(`cannot project event type "${event.type}"`);
  }

  // Merge into the call
  if (CALL_EVENT_TYPES.has(event.type)) {
    if (!event.callId) throw new Error(`${event.type} without call_id`);
    const call = await lockCall(
      run,
      event.callId,
      event.occurredAtMs,
      transaction
    );
    await saveCall(run, mergeCall(call, event), transaction);
  }

  // Merge into the agent
  if (AGENT_EVENT_TYPES.has(event.type)) {
    if (!event.agentId) throw new Error(`${event.type} without agent_id`);
    const agent = await lockAgent(
      run,
      event.agentId,
      event.occurredAtMs,
      transaction
    );
    await saveAgent(run, mergeAgent(agent, event), transaction);
  }

  // Bump the run version and mark the event processed
  await sequelize.query(
    `UPDATE runs SET version = version + 1
     WHERE account_id = :accountId AND run_id = :runId`,
    { replacements: run, transaction }
  );
  await sequelize.query(
    `UPDATE events SET processed_at = now(), next_attempt_at = NULL, last_error = NULL
     WHERE id = :id`,
    { replacements: { id: row.id }, transaction }
  );
  return run;
};

// Records a failed attempt with exponential backoff, quarantining after the last one
const recordFailure = async (
  eventPk: number,
  error: unknown
): Promise<ProjectionResult> => {
  const message = String(errorMessage(error));
  const [row] = await sequelize.query<{ process_attempts: number }>(
    `UPDATE events SET
       process_attempts = process_attempts + 1,
       last_error = :message,
       next_attempt_at = now() + make_interval(secs => :base * power(2, process_attempts))
     WHERE id = :eventPk
     RETURNING process_attempts`,
    {
      replacements: { eventPk, message, base: RETRY_BASE_SECONDS },
      type: QueryTypes.SELECT,
    }
  );

  // Log quarantine as an error, retries as warnings
  const attempts = row?.process_attempts ?? MAX_PROJECTION_ATTEMPTS;
  const quarantined = attempts >= MAX_PROJECTION_ATTEMPTS;
  logger.log(quarantined ? 'error' : 'warn', 'Projection failed', {
    eventPk,
    attempts,
    quarantined,
    error: message,
  });
  return {
    status: 'failed',
    eventPk,
    retryInMs: quarantined
      ? null
      : RETRY_BASE_SECONDS * 1000 * 2 ** (attempts - 1),
  };
};

// Runs one projection transaction; database outages propagate, any other error is a failed attempt so one bad event never stalls the queue
const runProjection = async (
  lockEvent: (transaction: Transaction) => Promise<EventRow | undefined>
): Promise<ProjectionResult | null> => {
  const locked: { pk: number | null } = { pk: null };
  try {
    // Lock the event, skip it if already done or quarantined, otherwise apply it
    const result = await sequelize.transaction(async transaction => {
      const row = await lockEvent(transaction);
      if (!row) return null;
      const eventPk = Number(row.id);
      locked.pk = eventPk;
      if (row.processed_at || row.process_attempts >= MAX_PROJECTION_ATTEMPTS) {
        return { status: 'skipped', eventPk } as const;
      }
      const run = await projectLockedEvent(row, transaction);
      return { status: 'applied', eventPk, run } as const;
    });

    // Tell live streams only after the commit
    if (result?.status === 'applied') liveBus.publishRunChanged(result.run);
    return result;
  } catch (error) {
    if (locked.pk === null || isDbUnavailable(error)) throw error;
    return recordFailure(locked.pk, error);
  }
};

// Projector path: claims the oldest due event no one else holds
export const claimAndApplyNext = () =>
  runProjection(async transaction => {
    const [row] = await sequelize.query<EventRow>(
      `SELECT * FROM events
       WHERE processed_at IS NULL
         AND process_attempts < :maxAttempts
         AND (next_attempt_at IS NULL OR next_attempt_at <= now())
       ORDER BY id
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
      {
        replacements: { maxAttempts: MAX_PROJECTION_ATTEMPTS },
        type: QueryTypes.SELECT,
        transaction,
      }
    );
    return row;
  });

// Catch-up path: waits for one specific event (no SKIP LOCKED), so if the projector holds it this skips after that commit
export const applyEventById = (eventPk: number) =>
  runProjection(async transaction => {
    const [row] = await sequelize.query<EventRow>(
      'SELECT * FROM events WHERE id = :eventPk FOR UPDATE',
      { replacements: { eventPk }, type: QueryTypes.SELECT, transaction }
    );
    return row;
  });

// Applies every pending event of a run before a read, ignoring backoff, so stats include every event that got a 2xx
export const catchUpRun = async (run: RunRef): Promise<number> => {
  const pending = await sequelize.query<{ id: string }>(
    `SELECT id FROM events
     WHERE account_id = :accountId AND run_id = :runId
       AND processed_at IS NULL AND process_attempts < :maxAttempts
     ORDER BY id`,
    {
      replacements: { ...run, maxAttempts: MAX_PROJECTION_ATTEMPTS },
      type: QueryTypes.SELECT,
    }
  );

  // One at a time, in id order
  let applied = 0;
  for (const { id } of pending) {
    const result = await applyEventById(Number(id));
    if (result?.status === 'applied') applied++;
  }
  return applied;
};

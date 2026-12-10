import { QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../../config/db';
import { logger } from '../../config/logger';
import { mergeAgent } from '../../domain/merge-agent';
import { mergeCall } from '../../domain/merge-call';
import { RunRef } from '../../interfaces/live-bus';
import { EVENT_TYPES } from '../../utils/constants/webhook';
import { isDbUnavailable } from '../../utils/db-errors';
import { liveBus } from '../live-bus';
import {
  EventRow,
  lockAgent,
  lockCall,
  saveAgent,
  saveCall,
  toProjectable,
} from './projection-repository';

/** After this many failed attempts an event is quarantined. */
export const MAX_PROJECTION_ATTEMPTS = 5;
const RETRY_BASE_SECONDS = 1;

const CALL_TYPES = new Set<string>([
  EVENT_TYPES.CALL_QUEUED,
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.CALL_ENDED,
]);
const AGENT_TYPES = new Set<string>([
  EVENT_TYPES.CALL_RINGING,
  EVENT_TYPES.CALL_ANSWERED,
  EVENT_TYPES.AGENT_STATUS_CHANGED,
]);

export type ProjectionResult =
  | { status: 'applied'; eventPk: number; run: RunRef }
  | { status: 'failed'; eventPk: number; retryInMs: number | null }
  | { status: 'skipped'; eventPk: number };

/**
 * Applies one event that the caller has locked. Lock order is always
 * event → call → agent → run, one row each, so projections cannot deadlock
 * with each other or with ingest (which also touches runs last).
 */
const projectLockedEvent = async (row: EventRow, transaction: Transaction) => {
  const run = { accountId: row.account_id, runId: row.run_id };
  const event = toProjectable(row);

  if (
    !CALL_TYPES.has(event.type) &&
    event.type !== EVENT_TYPES.AGENT_STATUS_CHANGED
  ) {
    throw new Error(`cannot project event type "${event.type}"`);
  }
  if (CALL_TYPES.has(event.type)) {
    if (!event.callId) throw new Error(`${event.type} without call_id`);
    const call = await lockCall(
      run,
      event.callId,
      event.occurredAtMs,
      transaction
    );
    await saveCall(run, mergeCall(call, event), transaction);
  }
  if (AGENT_TYPES.has(event.type)) {
    if (!event.agentId) throw new Error(`${event.type} without agent_id`);
    const agent = await lockAgent(
      run,
      event.agentId,
      event.occurredAtMs,
      transaction
    );
    await saveAgent(run, mergeAgent(agent, event), transaction);
  }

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

/** Records a failed attempt with exponential backoff (1 s, 2 s, 4 s, 8 s). */
const recordFailure = async (
  eventPk: number,
  error: unknown
): Promise<ProjectionResult> => {
  const message = error instanceof Error ? error.message : String(error);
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

/**
 * Runs one projection transaction. Infrastructure errors propagate (the
 * caller pauses); anything else is a failed attempt on that event, so one
 * bad event can never stall the queue.
 */
const runProjection = async (
  lockEvent: (transaction: Transaction) => Promise<EventRow | undefined>
): Promise<ProjectionResult | null> => {
  // Set inside the transaction callback; read in catch to record the failure.
  const locked: { pk: number | null } = { pk: null };
  try {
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
    if (result?.status === 'applied') liveBus.publishRunChanged(result.run);
    return result;
  } catch (error) {
    if (locked.pk === null || isDbUnavailable(error)) throw error;
    return recordFailure(locked.pk, error);
  }
};

/** Projector path: claims the oldest due event no one else holds. */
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

/**
 * Catch-up path: waits for (no SKIP LOCKED) and applies one specific event.
 * If the projector holds it, this blocks until that commit and then skips.
 */
export const applyEventById = (eventPk: number) =>
  runProjection(async transaction => {
    const [row] = await sequelize.query<EventRow>(
      'SELECT * FROM events WHERE id = :eventPk FOR UPDATE',
      { replacements: { eventPk }, type: QueryTypes.SELECT, transaction }
    );
    return row;
  });

/**
 * Catch-up on read: applies every pending event of a run before it is read,
 * ignoring backoff, so stats include every event that got a 2xx even when
 * the projector is behind. Quarantined events are left out (and logged).
 */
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
  let applied = 0;
  for (const { id } of pending) {
    const result = await applyEventById(Number(id));
    if (result?.status === 'applied') applied++;
  }
  return applied;
};

import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../shared/config/db';
import { computeStats } from '../../../shared/domain/compute-stats';
import { callOutcome, waitMs } from '../../../shared/domain/merge-call';
import { buildTimeline } from '../../../shared/domain/timeline';
import { RunRef } from '../../../shared/interfaces/live-bus';
import {
  DeliveryHealth,
  PipelineHealth,
  RecentCall,
  RunSnapshot,
  RunSummary,
} from '../../../shared/interfaces/snapshot';
import {
  loadRunAgents,
  loadRunCalls,
} from '../../../shared/services/projection/projection-repository';
import {
  catchUpRun,
  MAX_PROJECTION_ATTEMPTS,
} from '../../../shared/services/projection/projection-service';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';

const RECENT_CALLS_LIMIT = 25;
const RUNS_LIMIT = 50;

const byNatural = new Intl.Collator('en', { numeric: true }).compare;

export const listRuns = async (accountId: string): Promise<RunSummary[]> => {
  const rows = await sequelize.query<any>(
    `SELECT run_id, event_count, version, clock_ms, first_seen_at, last_event_at
     FROM runs WHERE account_id = :accountId
     ORDER BY last_event_at DESC
     LIMIT :limit`,
    { replacements: { accountId, limit: RUNS_LIMIT }, type: QueryTypes.SELECT }
  );
  return rows.map(row => ({
    runId: row.run_id,
    eventCount: row.event_count,
    version: row.version,
    clockMs: Number(row.clock_ms),
    firstSeenAt: new Date(row.first_seen_at).toISOString(),
    lastEventAt: new Date(row.last_event_at).toISOString(),
  }));
};

const loadDelivery = async (run: RunRef): Promise<DeliveryHealth> => {
  const [counts, [signature]] = await Promise.all([
    sequelize.query<{ outcome: string; n: string }>(
      `SELECT outcome, count(*) AS n FROM webhook_logs
       WHERE account_id = :accountId AND run_id = :runId
       GROUP BY outcome`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    ),
    sequelize.query<{ n: string }>(
      `SELECT count(*) AS n FROM webhook_logs
       WHERE account_id = :accountId AND outcome = :outcome
         AND received_at > now() - interval '1 hour'`,
      {
        replacements: {
          accountId: run.accountId,
          outcome: WEBHOOK_OUTCOMES.REJECTED_SIGNATURE,
        },
        type: QueryTypes.SELECT,
      }
    ),
  ]);
  const byOutcome = Object.fromEntries(
    counts.map(c => [c.outcome, Number(c.n)])
  );
  return {
    accepted: byOutcome[WEBHOOK_OUTCOMES.ACCEPTED] ?? 0,
    duplicate: byOutcome[WEBHOOK_OUTCOMES.DUPLICATE] ?? 0,
    ignored: byOutcome[WEBHOOK_OUTCOMES.IGNORED_UNKNOWN_TYPE] ?? 0,
    rejectedInvalid: byOutcome[WEBHOOK_OUTCOMES.REJECTED_INVALID] ?? 0,
    rejectedSignatureLastHour: Number(signature?.n ?? 0),
  };
};

const loadPipeline = async (run: RunRef): Promise<PipelineHealth> => {
  const [row] = await sequelize.query<any>(
    `SELECT
       count(*) FILTER (WHERE process_attempts < :max) AS pending,
       count(*) FILTER (WHERE process_attempts >= :max) AS quarantined,
       extract(epoch FROM now() - min(received_at) FILTER (WHERE process_attempts < :max)) * 1000
         AS oldest_pending_age_ms
     FROM events
     WHERE account_id = :accountId AND run_id = :runId AND processed_at IS NULL`,
    {
      replacements: { ...run, max: MAX_PROJECTION_ATTEMPTS },
      type: QueryTypes.SELECT,
    }
  );
  return {
    pending: Number(row.pending),
    quarantined: Number(row.quarantined),
    oldestPendingAgeMs:
      row.oldest_pending_age_ms === null
        ? null
        : Math.round(Number(row.oldest_pending_age_ms)),
  };
};

/**
 * The full dashboard state for a run. With catchUp, pending events are
 * applied first (used for initial loads; pushes after a projection skip it).
 */
export const buildRunSnapshot = async (
  run: RunRef,
  { catchUp }: { catchUp: boolean }
): Promise<RunSnapshot> => {
  if (catchUp) await catchUpRun(run);

  const [[runRow], calls, agents, delivery, pipeline] = await Promise.all([
    sequelize.query<{
      version: number;
      event_count: number;
      clock_ms: string;
    }>(
      'SELECT version, event_count, clock_ms FROM runs WHERE account_id = :accountId AND run_id = :runId',
      { replacements: { ...run }, type: QueryTypes.SELECT }
    ),
    loadRunCalls(run),
    loadRunAgents(run),
    loadDelivery(run),
    loadPipeline(run),
  ]);

  const clockMs = runRow ? Number(runRow.clock_ms) : null;

  const waiting = calls
    .filter(call => callOutcome(call) === 'waiting')
    .sort((a, b) => (a.queuedAtMs ?? Infinity) - (b.queuedAtMs ?? Infinity))
    .map(call => ({
      callId: call.callId,
      from: call.fromNumber,
      queue: call.queue,
      queuedAtMs: call.queuedAtMs,
      ringingAgentId: call.ringingAgentId,
    }));

  // calls arrive sorted by last_event_ms DESC.
  const recent: RecentCall[] = calls
    .filter(call => callOutcome(call) !== 'waiting')
    .slice(0, RECENT_CALLS_LIMIT)
    .map(call => ({
      callId: call.callId,
      outcome: callOutcome(call) as RecentCall['outcome'],
      waitMs: waitMs(call),
      agentId: call.agentId,
      lastEventMs: call.lastEventMs,
    }));

  return {
    ...run,
    exists: Boolean(runRow),
    version: runRow?.version ?? 0,
    eventCount: runRow?.event_count ?? 0,
    clockMs,
    stats: computeStats(calls, agents),
    waiting,
    agents: [...agents]
      .sort((a, b) => byNatural(a.agentId, b.agentId))
      .map(agent => ({
        agentId: agent.agentId,
        name: agent.name,
        status: agent.status,
        statusAtMs: agent.statusAtMs,
      })),
    recent,
    timeline: buildTimeline(calls, clockMs),
    delivery,
    pipeline,
    generatedAt: new Date().toISOString(),
  };
};

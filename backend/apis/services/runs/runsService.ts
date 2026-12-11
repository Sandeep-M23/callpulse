import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../shared/config/db';
import { computeStats } from '../../../shared/domain/computeStats';
import { buildTimeline } from '../../../shared/domain/timeline';
import { RunRef } from '../../../shared/interfaces/liveBus';
import {
  DeliveryHealth,
  PipelineHealth,
  RunSnapshot,
  RunSummary,
} from '../../../shared/interfaces/snapshot';
import {
  loadRunAgents,
  loadRunCalls,
} from '../../../shared/services/projection/projectionRepository';
import { catchUpRun } from '../../../shared/services/projection/projectionService';
import { MAX_PROJECTION_ATTEMPTS } from '../../../shared/utils/constants/projection';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';
import { callOutcome } from '../../../shared/utils/helpers/calls';
import { byNatural } from '../../../shared/utils/helpers/sort';
import {
  CountRow,
  OutcomeCountRow,
  PipelineRow,
  RunListRow,
  RunRow,
} from '../../interfaces/services/runs';
import { RECENT_CALLS_LIMIT, RUNS_LIMIT } from '../../utils/constants/runs';
import {
  byQueuedAt,
  toAgentView,
  toRecentCall,
  toRunSummary,
  toWaitingCall,
} from '../../utils/helpers/runs';

// An account's most recently active runs
export const listRuns = async (accountId: string): Promise<RunSummary[]> => {
  const rows = await sequelize.query<RunListRow>(
    `SELECT run_id, event_count, version, clock_ms, first_seen_at, last_event_at
     FROM runs WHERE account_id = :accountId
     ORDER BY last_event_at DESC
     LIMIT :limit`,
    { replacements: { accountId, limit: RUNS_LIMIT }, type: QueryTypes.SELECT }
  );
  return rows.map(toRunSummary);
};

// Delivery counts by outcome for the run, plus signature rejections across the account in the last hour
const loadDelivery = async (run: RunRef): Promise<DeliveryHealth> => {
  const [counts, [signature]] = await Promise.all([
    sequelize.query<OutcomeCountRow>(
      `SELECT outcome, count(*) AS n FROM webhook_logs
       WHERE account_id = :accountId AND run_id = :runId
       GROUP BY outcome`,
      { replacements: { ...run }, type: QueryTypes.SELECT }
    ),
    sequelize.query<CountRow>(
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

  // Missing outcomes count as zero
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

// Unprocessed events split into pending and quarantined, with the age of the oldest pending one
const loadPipeline = async (run: RunRef): Promise<PipelineHealth> => {
  const [row] = await sequelize.query<PipelineRow>(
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

// The full dashboard state for a run; catchUp applies pending events first (initial loads, not live pushes)
export const buildRunSnapshot = async (
  run: RunRef,
  { catchUp }: { catchUp: boolean }
): Promise<RunSnapshot> => {
  if (catchUp) await catchUpRun(run);

  // Load everything the snapshot needs in parallel
  const [[runRow], calls, agents, delivery, pipeline] = await Promise.all([
    sequelize.query<RunRow>(
      'SELECT version, event_count, clock_ms FROM runs WHERE account_id = :accountId AND run_id = :runId',
      { replacements: { ...run }, type: QueryTypes.SELECT }
    ),
    loadRunCalls(run),
    loadRunAgents(run),
    loadDelivery(run),
    loadPipeline(run),
  ]);
  const clockMs = runRow ? Number(runRow.clock_ms) : null;

  // Queue, oldest first
  const waiting = calls
    .filter(call => callOutcome(call) === 'waiting')
    .sort(byQueuedAt)
    .map(toWaitingCall);

  // Latest answered or ended calls; calls already arrive newest first
  const recent = calls
    .filter(call => callOutcome(call) !== 'waiting')
    .slice(0, RECENT_CALLS_LIMIT)
    .map(toRecentCall);

  // Unknown runs come back as an empty snapshot with exists: false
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
      .map(toAgentView),
    recent,
    timeline: buildTimeline(calls, clockMs),
    delivery,
    pipeline,
    generatedAt: new Date().toISOString(),
  };
};

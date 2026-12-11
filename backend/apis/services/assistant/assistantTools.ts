import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../shared/config/db';
import {
  loadRunAgents,
  loadRunCalls,
} from '../../../shared/services/projection/projectionRepository';
import { callOutcome } from '../../../shared/utils/helpers/calls';
import { byNatural } from '../../../shared/utils/helpers/sort';
import {
  AssistantLogRow,
  AssistantProblemRow,
  AssistantTool,
} from '../../interfaces/services/assistant';
import { OutcomeCountRow } from '../../interfaces/services/runs';
import { TOOL_ROW_LIMIT } from '../../utils/constants/assistant';
import {
  toAssistantAgent,
  toAssistantCall,
  toAssistantLog,
  toProblemSummary,
} from '../../utils/helpers/assistant';
import { buildRunSnapshot } from '../runs/runsService';

// Read-only lookups the model can call; every query is fixed to the run being asked about
export const ASSISTANT_TOOLS: Record<string, AssistantTool> = {
  // Stats contract plus delivery and processing health
  get_run_overview: async run => {
    const snapshot = await buildRunSnapshot(run, { catchUp: true });
    return {
      run_id: snapshot.runId,
      exists: snapshot.exists,
      events_stored: snapshot.eventCount,
      stats: snapshot.stats,
      webhook_delivery: snapshot.delivery,
      processing: snapshot.pipeline,
    };
  },

  // Calls in call order, optionally only one outcome
  list_calls: async (run, { outcome }) => {
    const calls = (await loadRunCalls(run))
      .filter(call => !outcome || callOutcome(call) === outcome)
      .sort((a, b) => byNatural(a.callId, b.callId));
    return {
      total: calls.length,
      truncated: calls.length > TOOL_ROW_LIMIT,
      calls: calls.slice(0, TOOL_ROW_LIMIT).map(toAssistantCall),
    };
  },

  // Agents with status and answered-call counts
  list_agents: async run => {
    const [agents, calls] = await Promise.all([
      loadRunAgents(run),
      loadRunCalls(run),
    ]);
    return {
      total: agents.length,
      agents: agents
        .sort((a, b) => byNatural(a.agentId, b.agentId))
        .map(agent => toAssistantAgent(agent, calls)),
    };
  },

  // Webhook deliveries joined to their stored event, newest first, with counts and a complete per-call breakdown of non-accepted deliveries, so a cut-off list is never mistaken for the whole
  get_webhook_logs: async (run, { outcome, call_id }) => {
    const filters = {
      ...run,
      outcome: typeof outcome === 'string' ? outcome : null,
      callId: typeof call_id === 'string' ? call_id : null,
    };
    const [rows, counts, problems] = await Promise.all([
      sequelize.query<AssistantLogRow>(
        `SELECT l.id, l.received_at, l.outcome, l.http_status, l.reason,
              l.event_id, l.event_type, e.call_id, e.agent_id, e.occurred_at_ms
       FROM webhook_logs l
       LEFT JOIN events e ON e.id = l.event_pk
       WHERE l.account_id = :accountId AND l.run_id = :runId
         AND (CAST(:outcome AS text) IS NULL OR l.outcome = :outcome)
         AND (CAST(:callId AS text) IS NULL OR e.call_id = :callId)
       ORDER BY l.id DESC
       LIMIT :limit`,
        {
          replacements: { ...filters, limit: TOOL_ROW_LIMIT },
          type: QueryTypes.SELECT,
        }
      ),
      sequelize.query<OutcomeCountRow>(
        `SELECT l.outcome, count(*) AS n
         FROM webhook_logs l
         LEFT JOIN events e ON e.id = l.event_pk
         WHERE l.account_id = :accountId AND l.run_id = :runId
           AND (CAST(:outcome AS text) IS NULL OR l.outcome = :outcome)
           AND (CAST(:callId AS text) IS NULL OR e.call_id = :callId)
         GROUP BY l.outcome`,
        { replacements: filters, type: QueryTypes.SELECT }
      ),
      sequelize.query<AssistantProblemRow>(
        `SELECT l.outcome, e.call_id, e.agent_id, count(*) AS n
         FROM webhook_logs l
         LEFT JOIN events e ON e.id = l.event_pk
         WHERE l.account_id = :accountId AND l.run_id = :runId
           AND l.outcome <> 'accepted'
         GROUP BY l.outcome, e.call_id, e.agent_id
         ORDER BY l.outcome, e.call_id, e.agent_id`,
        { replacements: filters, type: QueryTypes.SELECT }
      ),
    ]);
    const byOutcome = Object.fromEntries(
      counts.map(c => [c.outcome, Number(c.n)])
    );
    const totalMatching = counts.reduce((sum, c) => sum + Number(c.n), 0);
    return {
      total_matching: totalMatching,
      by_outcome: byOutcome,
      returned: rows.length,
      truncated: totalMatching > rows.length,
      problem_deliveries_by_subject: toProblemSummary(problems),
      logs: rows.map(toAssistantLog),
    };
  },
};

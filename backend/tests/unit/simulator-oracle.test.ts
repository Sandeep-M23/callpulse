import { computeStats } from '../../shared/domain/compute-stats';
import { mergeAgent } from '../../shared/domain/merge-agent';
import { mergeCall } from '../../shared/domain/merge-call';
import { parseWebhookEvent } from '../../shared/domain/parse-webhook-event';
import {
  AgentState,
  CallState,
  Stats,
} from '../../shared/interfaces/projection';
import { EVENT_TYPES } from '../../shared/utils/constants/webhook';
import { loadSimulatorFixtures } from '../helpers/simulator';

/**
 * Runs the grader's own event plans through the real parser and merges and
 * compares with the grader's own expected stats, for every check × 50 seeds,
 * in delivered order and in shuffled orders. Shuffles prove the merges are
 * order-independent, which is what makes duplicates, retries and
 * out-of-order delivery safe.
 */
const SEEDS = 50;
const SHUFFLES_PER_RUN = 3;
const fixtures = loadSimulatorFixtures(SEEDS);

// Same mulberry32 the simulator uses, so shuffles are reproducible.
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const shuffled = <T>(items: T[], seed: number) => {
  const random = rng(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** What the store + projector do: dedupe by event_id (first wins), then merge. */
const project = (bodies: string[]): Stats => {
  const seen = new Set<string>();
  const calls = new Map<string, CallState>();
  const agents = new Map<string, AgentState>();

  for (const body of bodies) {
    const parsed = parseWebhookEvent(Buffer.from(body));
    if (!parsed.ok || !parsed.known)
      throw new Error(`unexpected rejection: ${body}`);
    const { event } = parsed;
    if (seen.has(event.eventId)) continue;
    seen.add(event.eventId);

    if (event.callId)
      calls.set(
        event.callId,
        mergeCall(calls.get(event.callId) ?? null, event)
      );
    if (
      event.agentId &&
      event.type !== EVENT_TYPES.CALL_QUEUED &&
      event.type !== EVENT_TYPES.CALL_ENDED
    ) {
      agents.set(
        event.agentId,
        mergeAgent(agents.get(event.agentId) ?? null, event)
      );
    }
  }
  return computeStats([...calls.values()], [...agents.values()]);
};

const flatten = (stats: Stats): Record<string, number> => {
  const { agents, ...rest } = stats;
  return {
    ...rest,
    ...Object.fromEntries(
      Object.entries(agents).map(([k, v]) => [`agents.${k}`, v])
    ),
  };
};

/** Counts exact; decimals within 0.05 (the grader allows 0.5). */
const expectMatches = (actual: Stats, expected: Record<string, number>) => {
  const flat = flatten(actual);
  for (const [key, value] of Object.entries(expected)) {
    if (/seconds|percent/.test(key))
      expect(Math.abs(flat[key] - value)).toBeLessThanOrEqual(0.05);
    else expect({ [key]: flat[key] }).toEqual({ [key]: value });
  }
};

describe('simulator oracle', () => {
  it('loads fixtures for every check', () => {
    expect(new Set(fixtures.map(f => f.check)).size).toBe(10);
    expect(fixtures).toHaveLength(10 * SEEDS);
  });

  describe.each([...new Set(fixtures.map(f => f.check))])('%s', check => {
    const runs = fixtures.filter(f => f.check === check);

    it(`matches expected stats in delivered order (${SEEDS} seeds)`, () => {
      for (const run of runs) expectMatches(project(run.bodies), run.expected);
    });

    it(`matches expected stats in ${SHUFFLES_PER_RUN} random orders per seed`, () => {
      for (const run of runs) {
        for (let s = 0; s < SHUFFLES_PER_RUN; s++) {
          expectMatches(
            project(shuffled(run.bodies, run.seed * 100 + s)),
            run.expected
          );
        }
      }
    });
  });
});

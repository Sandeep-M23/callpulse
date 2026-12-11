import { computeStats } from '../../shared/domain/computeStats';
import { mergeAgent } from '../../shared/domain/mergeAgent';
import { mergeCall } from '../../shared/domain/mergeCall';
import {
  AgentState,
  CallState,
  ProjectableEvent,
} from '../../shared/interfaces/projection';
import { WebhookEventType } from '../../shared/interfaces/webhookEvent';
import { callOutcome } from '../../shared/utils/helpers/calls';

// Contract cases the public simulator never generates (SIMULATION.md S6, S8b, S21, S22)

const T = (seconds: number) =>
  Date.UTC(2026, 0, 15, 23, 50, 0) + seconds * 1000;
let n = 0;
const ev = (
  type: WebhookEventType,
  atSeconds: number,
  fields: Partial<ProjectableEvent> = {}
): ProjectableEvent => ({
  eventId: `e${String(++n).padStart(4, '0')}`,
  type,
  occurredAtMs: T(atSeconds),
  callId: 'c1',
  agentId: null,
  data: {},
  ...fields,
});

const foldCalls = (events: ProjectableEvent[]) => {
  const calls = new Map<string, CallState>();
  for (const e of events) {
    calls.set(e.callId!, mergeCall(calls.get(e.callId!) ?? null, e));
  }
  return [...calls.values()];
};
const foldAgent = (events: ProjectableEvent[]) =>
  events.reduce<AgentState | null>((a, e) => mergeAgent(a, e), null)!;

const permutations = <T>(items: T[]): T[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item, i) =>
        permutations([...items.slice(0, i), ...items.slice(i + 1)]).map(p => [
          item,
          ...p,
        ])
      );

describe('mergeCall', () => {
  const queued = ev('call.queued', 0, {
    data: { from: '+1', queue: 'support' },
  });
  const ringing = ev('call.ringing', 12, { agentId: 'a1' });
  const answered = ev('call.answered', 14, { agentId: 'a1' });
  const ended = ev('call.ended', 90, { data: { reason: 'completed' } });

  it('reaches the same state for every arrival order of a lifecycle', () => {
    const results = permutations([queued, ringing, answered, ended]).map(
      order => JSON.stringify(foldCalls(order))
    );
    expect(new Set(results).size).toBe(1);
    expect(foldCalls([queued, ringing, answered, ended])[0]).toMatchObject({
      queuedAtMs: T(0),
      answeredAtMs: T(14),
      agentId: 'a1',
      endedAtMs: T(90),
      endReason: 'completed',
      lastEventMs: T(90),
    });
  });

  it('is idempotent: re-applying an event changes nothing', () => {
    const once = foldCalls([queued, answered]);
    expect(foldCalls([queued, answered, answered, queued])).toEqual(once);
  });

  it('treats a late ringing as display-only (S5)', () => {
    const [call] = foldCalls([queued, answered, ended, ringing]);
    expect(callOutcome(call)).toBe('completed');
    expect(call.ringingAgentId).toBe('a1');
  });

  it('keeps the earliest of two ended events, whatever the order (S22)', () => {
    const completed = ev('call.ended', 120, { data: { reason: 'completed' } });
    const abandoned = ev('call.ended', 125, { data: { reason: 'abandoned' } });
    expect(foldCalls([abandoned, completed])[0].endReason).toBe('completed');
    expect(foldCalls([completed, abandoned])[0].endReason).toBe('completed');
  });

  it('keeps the earliest answer and its agent (S22)', () => {
    const byA1 = ev('call.answered', 60, { agentId: 'a1' });
    const byA2 = ev('call.answered', 62, { agentId: 'a2' });
    expect(foldCalls([byA2, byA1])[0]).toMatchObject({
      answeredAtMs: T(60),
      agentId: 'a1',
    });
  });

  it('breaks equal-timestamp ties on event id, deterministically', () => {
    const x = {
      ...ev('call.ended', 50, { data: { reason: 'completed' } }),
      eventId: 'e-a',
    };
    const y = {
      ...ev('call.ended', 50, { data: { reason: 'abandoned' } }),
      eventId: 'e-b',
    };
    expect(foldCalls([x, y])[0].endReason).toBe('completed');
    expect(foldCalls([y, x])[0].endReason).toBe('completed');
  });
});

describe('mergeAgent', () => {
  it('keeps the latest status regardless of arrival order (S8a)', () => {
    const available = ev('agent.status_changed', 0, {
      callId: null,
      agentId: 'a3',
      data: { status: 'available', name: 'Agent 3' },
    });
    const onCall = ev('agent.status_changed', 30, {
      callId: null,
      agentId: 'a3',
      data: { status: 'on_call' },
    });
    const onBreak = ev('agent.status_changed', 60, {
      callId: null,
      agentId: 'a3',
      data: { status: 'break' },
    });
    for (const order of permutations([available, onCall, onBreak])) {
      expect(foldAgent(order)).toMatchObject({
        status: 'break',
        statusAtMs: T(60),
        firstSeenMs: T(0),
      });
    }
  });

  it('breaks a timestamp tie on event id in either order (S8b)', () => {
    const a = {
      ...ev('agent.status_changed', 120, {
        callId: null,
        agentId: 'a1',
        data: { status: 'available' },
      }),
      eventId: 'r-e30',
    };
    const b = {
      ...ev('agent.status_changed', 120, {
        callId: null,
        agentId: 'a1',
        data: { status: 'offline' },
      }),
      eventId: 'r-e31',
    };
    expect(foldAgent([a, b]).status).toBe('offline');
    expect(foldAgent([b, a]).status).toBe('offline');
  });

  it('records agents seen only on calls without giving them a status (S9)', () => {
    const agent = foldAgent([ev('call.answered', 10, { agentId: 'a9' })]);
    expect(agent).toMatchObject({
      agentId: 'a9',
      status: null,
      firstSeenMs: T(10),
    });
  });
});

describe('computeStats', () => {
  it('returns zeros, with every agent key, for an empty run (S13)', () => {
    expect(computeStats([], [])).toEqual({
      total_calls: 0,
      answered: 0,
      abandoned: 0,
      in_progress: 0,
      waiting: 0,
      avg_wait_seconds: 0,
      sla_percent: 0,
      agents: { available: 0, on_call: 0, break: 0, offline: 0 },
    });
  });

  it('counts a call with no call.queued but leaves it out of the wait (S6)', () => {
    const calls = foldCalls([
      ev('call.answered', 50, { callId: 'c4', agentId: 'a1' }),
      ev('call.ended', 120, { callId: 'c4', data: { reason: 'completed' } }),
      ev('call.queued', 60, { callId: 'c5', data: { from: '+1', queue: 'q' } }),
      ev('call.answered', 70, { callId: 'c5', agentId: 'a1' }),
      ev('call.queued', 65, { callId: 'c6', data: { from: '+1', queue: 'q' } }),
      ev('call.ended', 95, { callId: 'c6', data: { reason: 'abandoned' } }),
    ]);
    expect(computeStats(calls, [])).toMatchObject({
      total_calls: 3,
      answered: 2,
      abandoned: 1,
      in_progress: 1,
      waiting: 0,
      avg_wait_seconds: 10,
      sla_percent: 33.3,
    });
  });

  it('counts exactly 20.000 s inside the SLA and 20.001 s outside (S7)', () => {
    const calls = [20_000, 20_001].map(
      (wait, i) =>
        foldCalls([
          ev('call.queued', 0, {
            callId: `c${i}`,
            data: { from: '+1', queue: 'q' },
          }),
          {
            ...ev('call.answered', 0, { callId: `c${i}`, agentId: 'a1' }),
            occurredAtMs: T(0) + wait,
          },
        ])[0]
    );
    expect(computeStats(calls, []).sla_percent).toBe(50);
  });

  it('never counts an answered call as abandoned, even if ended as abandoned (S22)', () => {
    const calls = foldCalls([
      ev('call.queued', 0, { data: { from: '+1', queue: 'q' } }),
      ev('call.answered', 5, { agentId: 'a1' }),
      ev('call.ended', 40, { data: { reason: 'abandoned' } }),
    ]);
    expect(computeStats(calls, [])).toMatchObject({
      answered: 1,
      abandoned: 0,
      in_progress: 0,
    });
  });

  it('counts a completed-but-never-answered call in total only (anomaly)', () => {
    const calls = foldCalls([
      ev('call.ended', 40, { data: { reason: 'completed' } }),
    ]);
    expect(callOutcome(calls[0])).toBe('anomaly');
    expect(computeStats(calls, [])).toMatchObject({
      total_calls: 1,
      answered: 0,
      abandoned: 0,
      waiting: 0,
      in_progress: 0,
    });
  });

  it('excludes status-less agents from the agent counts', () => {
    const agents = [
      foldAgent([
        ev('agent.status_changed', 0, {
          callId: null,
          agentId: 'a1',
          data: { status: 'on_call' },
        }),
      ]),
      foldAgent([ev('call.answered', 5, { agentId: 'a9' })]),
    ];
    expect(computeStats([], agents).agents).toEqual({
      available: 0,
      on_call: 1,
      break: 0,
      offline: 0,
    });
  });
});

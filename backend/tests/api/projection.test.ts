import request from 'supertest';
import { createApp } from '../../apis/app';
import { sequelize } from '../../shared/config/db';
import { liveBus } from '../../shared/services/liveBus';
import { projectorSignal } from '../../shared/services/projectorSignal';
import { createProjector } from '../../workers/projector';
import { count, resetDb, rows } from '../helpers/db';
import { postWebhook } from '../helpers/webhook';
import { Projector } from '../../shared/interfaces/projector';

const app = createApp();
const RUN = 'proj-1';
const at = (s: number) =>
  new Date(Date.UTC(2026, 0, 15, 23, 50, s)).toISOString();

let n = 0;
const event = (
  type: string,
  s: number,
  fields: Record<string, unknown> = {}
) => ({
  event_id: `${RUN}-e${++n}`,
  run_id: RUN,
  type,
  occurred_at: at(s),
  ...fields,
});

// One completed call (wait 12 s), one waiting call, one agent on call
const lifecycle = () => [
  event('agent.status_changed', 0, {
    agent_id: 'a1',
    data: { status: 'available', name: 'Agent 1' },
  }),
  event('call.queued', 2, {
    call_id: 'c1',
    data: { from: '+1', queue: 'support' },
  }),
  event('call.answered', 14, { call_id: 'c1', agent_id: 'a1' }),
  event('agent.status_changed', 15, {
    agent_id: 'a1',
    data: { status: 'on_call' },
  }),
  event('call.queued', 20, {
    call_id: 'c2',
    data: { from: '+2', queue: 'support' },
  }),
];
const expectedLifecycleStats = {
  total_calls: 2,
  answered: 1,
  abandoned: 0,
  in_progress: 1,
  waiting: 1,
  avg_wait_seconds: 12,
  sla_percent: 100,
  agents: { available: 0, on_call: 1, break: 0, offline: 0 },
};

const getStats = (runId = RUN) =>
  request(app).get('/api/stats').query({ run_id: runId });
const pendingCount = async () =>
  Number(
    (
      await rows<{ n: string }>(
        'SELECT count(*) AS n FROM events WHERE processed_at IS NULL'
      )
    )[0].n
  );

let projector: Projector | null = null;
const startProjector = () => {
  projector = createProjector({
    signal: projectorSignal,
    pollMs: 50,
    idleAfterMs: 60_000,
  });
  projector.start();
  return projector;
};

beforeEach(resetDb);
afterEach(async () => {
  await projector?.stop();
  projector = null;
});
afterAll(() => sequelize.close());

describe('GET /api/stats', () => {
  it('answers 400 without run_id', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/run_id/);
  });

  it('answers all zeros, with every agent key, for an unknown run', async () => {
    const res = await getStats('never-seen');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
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

  it('catches up on read: correct stats with no projector running (S14)', async () => {
    for (const e of lifecycle()) await postWebhook(app, e);
    expect(await pendingCount()).toBe(5);

    const res = await getStats();

    expect(res.body).toEqual(expectedLifecycleStats);
    expect(await pendingCount()).toBe(0);
    const [run] = await rows<{ version: number; event_count: number }>(
      'SELECT version, event_count FROM runs'
    );
    expect(run).toEqual({ version: 5, event_count: 5 });
  });

  it('applies each event exactly once when several readers catch up together', async () => {
    for (const e of lifecycle()) await postWebhook(app, e);

    const results = await Promise.all(
      Array.from({ length: 6 }, () => getStats())
    );

    for (const res of results) expect(res.body).toEqual(expectedLifecycleStats);
    const [run] = await rows<{ version: number }>('SELECT version FROM runs');
    expect(run.version).toBe(5);
  });

  it('scopes stats to the account', async () => {
    for (const e of lifecycle()) await postWebhook(app, e);
    const other = await request(app)
      .get('/api/stats')
      .query({ run_id: RUN, account_id: 'acme' });
    expect(other.body.total_calls).toBe(0);
  });
});

describe('projector', () => {
  it('projects events in the background as they arrive', async () => {
    const changed: unknown[] = [];
    const stop = liveBus.onRunChanged(run => changed.push(run));
    startProjector();

    for (const e of lifecycle()) await postWebhook(app, e);
    await projector!.whenIdle();
    stop();

    expect(await pendingCount()).toBe(0);
    const [call] = await rows<any>("SELECT * FROM calls WHERE call_id = 'c1'");
    expect(call).toMatchObject({ agent_id: 'a1', end_reason: null });
    expect(Number(call.answered_at_ms) - Number(call.queued_at_ms)).toBe(
      12_000
    );
    const [agent] = await rows<any>('SELECT * FROM agents');
    expect(agent).toMatchObject({
      agent_id: 'a1',
      status: 'on_call',
      name: 'Agent 1',
    });
    expect(changed).toHaveLength(5);
    expect(changed[0]).toEqual({ accountId: 'default', runId: RUN });
  });

  it('drains events left pending before it started, e.g. after a crash (S15)', async () => {
    for (const e of lifecycle()) await postWebhook(app, e);
    expect(await pendingCount()).toBe(5);

    startProjector();
    await projector!.whenIdle();

    expect(await pendingCount()).toBe(0);
    expect((await getStats()).body).toEqual(expectedLifecycleStats);
  });

  it('backs off a failing event, keeps projecting others, and quarantines after 5 attempts (S16)', async () => {
    await postWebhook(app, lifecycle()[0]);
    // A row that passed ingest but cannot be projected (simulates a bug)
    await sequelize.query(
      `INSERT INTO events (account_id, run_id, event_id, type, occurred_at_ms, payload, payload_hash)
       VALUES ('default', :run, 'poison', 'call.answered', 0, '{}', repeat('0', 64))`,
      { replacements: { run: RUN } }
    );
    await postWebhook(
      app,
      event('call.queued', 3, {
        call_id: 'c9',
        data: { from: '+9', queue: 'q' },
      })
    );

    startProjector();
    await projector!.whenIdle();

    const [poison] = await rows<any>(
      "SELECT * FROM events WHERE event_id = 'poison'"
    );
    expect(poison).toMatchObject({ processed_at: null, process_attempts: 1 });
    expect(poison.last_error).toMatch(/without call_id/);
    expect(new Date(poison.next_attempt_at).getTime()).toBeGreaterThan(
      Date.now()
    );
    // The healthy event behind it went through
    expect(await count('calls')).toBe(1);

    // Fast-forward to the last allowed attempt
    await sequelize.query(
      "UPDATE events SET process_attempts = 4, next_attempt_at = NULL WHERE event_id = 'poison'"
    );
    projectorSignal.kick({ accountId: 'default', runId: RUN });
    await projector!.whenIdle();
    const [quarantined] = await rows<any>(
      "SELECT process_attempts FROM events WHERE event_id = 'poison'"
    );
    expect(quarantined.process_attempts).toBe(5);

    // Stats still answer; the quarantined event is simply left out
    const res = await getStats();
    expect(res.status).toBe(200);
    expect(res.body.waiting).toBe(1);
  });
});

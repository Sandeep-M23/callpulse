import { createApp } from '../../apis/app';
import { sequelize } from '../../shared/config/db';
import { projectorSignal } from '../../shared/services/projector-signal';
import { count, createAccount, resetDb, rows } from '../helpers/db';
import { callEvent, postWebhook, sign } from '../helpers/webhook';

const app = createApp();

interface LogRow {
  account_id: string | null;
  outcome: string;
  http_status: number;
  reason: string | null;
  run_id: string | null;
  event_id: string | null;
  event_pk: string | null;
  payload_conflict: boolean;
  body_sha256: string | null;
  body_bytes: number;
}

const logs = () => rows<LogRow>('SELECT * FROM webhook_logs ORDER BY id');

beforeEach(resetDb);
afterAll(() => sequelize.close());

describe('POST /webhooks/calls: accepted', () => {
  it('stores the event as a pending job, opens the run and logs the delivery', async () => {
    const event = callEvent();
    const res = await postWebhook(app, event);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      message: 'accepted',
      data: { event_id: event.event_id, duplicate: false },
    });

    const [stored] = await rows<any>('SELECT * FROM events');
    expect(stored).toMatchObject({
      account_id: 'default',
      run_id: 'r1',
      event_id: event.event_id,
      type: 'call.answered',
      call_id: 'r1-c1',
      agent_id: 'r1-a1',
      processed_at: null,
      process_attempts: 0,
    });
    expect(Number(stored.occurred_at_ms)).toBe(Date.parse(event.occurred_at));
    expect(stored.payload).toEqual(event);

    const [run] = await rows<any>('SELECT * FROM runs');
    expect(run).toMatchObject({
      account_id: 'default',
      run_id: 'r1',
      event_count: 1,
      version: 0,
    });

    const [log] = await logs();
    expect(log).toMatchObject({
      outcome: 'accepted',
      http_status: 200,
      account_id: 'default',
      event_id: event.event_id,
      payload_conflict: false,
    });
    expect(Number(log.event_pk)).toBe(Number(stored.id));
    expect(log.body_sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('accepts a body with no Content-Type header', async () => {
    const res = await postWebhook(app, callEvent(), { contentType: null });
    expect(res.status).toBe(200);
    expect(await count('events')).toBe(1);
  });

  it('kicks the projector only for newly stored events', async () => {
    const kicks: unknown[] = [];
    const stop = projectorSignal.onKick(target => kicks.push(target));
    const event = callEvent();
    await postWebhook(app, event);
    await postWebhook(app, event);
    stop();
    expect(kicks).toEqual([{ accountId: 'default', runId: 'r1' }]);
  });

  it('keeps the run clock at the latest occurred_at when older events arrive later', async () => {
    await postWebhook(
      app,
      callEvent({ occurred_at: '2026-01-15T23:55:00.000Z' })
    );
    await postWebhook(
      app,
      callEvent({ occurred_at: '2026-01-15T23:50:00.000Z' })
    );
    const [run] = await rows<{ clock_ms: string; event_count: number }>(
      'SELECT clock_ms, event_count FROM runs'
    );
    expect(Number(run.clock_ms)).toBe(Date.parse('2026-01-15T23:55:00.000Z'));
    expect(run.event_count).toBe(2);
  });
});

describe('POST /webhooks/calls: duplicates', () => {
  it('stores a re-delivered event once and logs each attempt', async () => {
    const event = callEvent();
    const statuses = [];
    for (let i = 0; i < 3; i++)
      statuses.push((await postWebhook(app, event)).status);

    expect(statuses).toEqual([200, 200, 200]);
    expect(await count('events')).toBe(1);
    const [run] = await rows<{ event_count: number }>(
      'SELECT event_count FROM runs'
    );
    expect(run.event_count).toBe(1);
    expect((await logs()).map(l => l.outcome)).toEqual([
      'accepted',
      'duplicate',
      'duplicate',
    ]);
  });

  it('resolves concurrent deliveries of the same event to exactly one stored row', async () => {
    const event = callEvent();
    const results = await Promise.all(
      Array.from({ length: 8 }, () => postWebhook(app, event))
    );

    expect(results.every(r => r.status === 200)).toBe(true);
    expect(results.filter(r => r.body.message === 'accepted')).toHaveLength(1);
    expect(await count('events')).toBe(1);
  });

  it('keeps the first body when the same event_id arrives with different content', async () => {
    const event = callEvent();
    await postWebhook(app, event);
    const res = await postWebhook(app, { ...event, agent_id: 'r1-a2' });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('duplicate');
    const [stored] = await rows<{ agent_id: string }>(
      'SELECT agent_id FROM events'
    );
    expect(stored.agent_id).toBe('r1-a1');
    const conflict = (await logs())[1];
    expect(conflict).toMatchObject({
      outcome: 'duplicate',
      payload_conflict: true,
      reason: 'payload_conflict',
    });
  });
});

describe('POST /webhooks/calls: signatures (401, nothing stored)', () => {
  const event = callEvent();
  const raw = JSON.stringify(event);

  it.each([
    ['missing header', null, 'missing_signature'],
    ['no sha256= prefix', sign(raw).slice(7), 'malformed_signature'],
    ['wrong secret', sign(raw, 'not-the-secret'), 'signature_mismatch'],
  ])('rejects %s', async (_case, signature, reason) => {
    const res = await postWebhook(app, raw, { signature });

    expect(res.status).toBe(401);
    expect(await count('events')).toBe(0);
    expect(await count('runs')).toBe(0);
    const [log] = await logs();
    expect(log).toMatchObject({
      outcome: 'rejected_signature',
      http_status: 401,
      reason,
      run_id: null,
      event_id: null,
    });
    expect(log.body_bytes).toBe(Buffer.byteLength(raw));
  });

  it('answers 401, not 400, when the body is also invalid JSON', async () => {
    const res = await postWebhook(app, '{not json', {
      signature: sign('{other}'),
    });
    expect(res.status).toBe(401);
  });

  it('accepts an uppercase hex signature', async () => {
    const res = await postWebhook(app, raw, {
      signature: sign(raw)
        .replace(/[a-f]/g, c => c.toUpperCase())
        .replace('SHA', 'sha'),
    });
    expect(res.status).toBe(200);
  });
});

describe('POST /webhooks/calls: malformed bodies (400, nothing stored)', () => {
  it.each([
    ['invalid JSON', '{not json', 'invalid_json'],
    ['JSON array', '[]', 'not_an_object'],
    [
      'bad occurred_at',
      JSON.stringify(callEvent({ occurred_at: 'yesterday' })),
      'bad_occurred_at',
    ],
    [
      'impossible date',
      JSON.stringify(callEvent({ occurred_at: '2026-02-30T10:00:00Z' })),
      'bad_occurred_at',
    ],
    [
      'missing call_id',
      JSON.stringify(callEvent({ call_id: undefined })),
      'missing_field:call_id',
    ],
    [
      'bad end reason',
      JSON.stringify(
        callEvent({ type: 'call.ended', data: { reason: 'dropped' } })
      ),
      'invalid_value:data.reason',
    ],
  ])('rejects %s', async (_case, raw, reason) => {
    const res = await postWebhook(app, raw);

    expect(res.status).toBe(400);
    expect(res.body.data).toEqual({ reason });
    expect(await count('events')).toBe(0);
    expect(await count('runs')).toBe(0);
    const [log] = await logs();
    expect(log).toMatchObject({
      outcome: 'rejected_invalid',
      http_status: 400,
      reason,
    });
  });

  it('records the ids it could read from a rejected body', async () => {
    await postWebhook(
      app,
      callEvent({ event_id: 'r1-e99', occurred_at: 'nope' })
    );
    const [log] = await logs();
    expect(log).toMatchObject({ run_id: 'r1', event_id: 'r1-e99' });
  });

  it('answers 413 for oversized bodies', async () => {
    const res = await postWebhook(
      app,
      callEvent({ padding: 'x'.repeat(70_000) })
    );
    expect(res.status).toBe(413);
    const [log] = await logs();
    expect(log).toMatchObject({
      outcome: 'rejected_invalid',
      reason: 'payload_too_large',
    });
  });
});

describe('POST /webhooks/calls: unknown event types', () => {
  it('answers 202 and ignores a well-formed unknown type', async () => {
    const res = await postWebhook(app, callEvent({ type: 'call.transferred' }));

    expect(res.status).toBe(202);
    expect(await count('events')).toBe(0);
    const [log] = await logs();
    expect(log).toMatchObject({
      outcome: 'ignored_unknown_type',
      http_status: 202,
      event_id: expect.any(String),
    });
  });
});

describe('POST /webhooks/:accountId/calls: tenants', () => {
  beforeEach(() => createAccount('acme', 'acme-secret'));

  it('stores events under the URL account, signed with that account secret', async () => {
    const event = callEvent();
    const res = await postWebhook(app, event, {
      path: '/webhooks/acme/calls',
      secret: 'acme-secret',
    });
    expect(res.status).toBe(200);

    // The same ids under the default account are a different event.
    await postWebhook(app, event);
    const stored = await rows<{ account_id: string }>(
      'SELECT account_id FROM events ORDER BY id'
    );
    expect(stored.map(e => e.account_id)).toEqual(['acme', 'default']);
  });

  it("rejects another account's secret", async () => {
    const res = await postWebhook(app, callEvent(), {
      path: '/webhooks/acme/calls',
    });
    expect(res.status).toBe(401);
    expect((await logs())[0]).toMatchObject({
      account_id: 'acme',
      reason: 'signature_mismatch',
    });
  });

  it.each([
    ['an unknown account', '/webhooks/globex/calls'],
    ['an invalid account id', '/webhooks/NOT_VALID!/calls'],
  ])('answers 401 for %s without revealing it', async (_case, path) => {
    const res = await postWebhook(app, callEvent(), { path });
    expect(res.status).toBe(401);
    expect((await logs())[0]).toMatchObject({
      account_id: null,
      reason: 'unknown_account',
    });
  });

  it('treats an account without a secret as unknown', async () => {
    await createAccount('nosecret', null);
    const res = await postWebhook(app, callEvent(), {
      path: '/webhooks/nosecret/calls',
    });
    expect(res.status).toBe(401);
  });
});

describe('POST /webhooks/calls: database unavailable', () => {
  it('answers 503 with Retry-After so the vendor retries', async () => {
    const outage = Object.assign(new Error('pool timeout'), {
      name: 'SequelizeConnectionAcquireTimeoutError',
    });
    const spy = jest
      .spyOn(sequelize, 'transaction')
      .mockRejectedValueOnce(outage);

    const res = await postWebhook(app, callEvent());

    expect(res.status).toBe(503);
    expect(res.headers['retry-after']).toBe('1');
    spy.mockRestore();
    expect(await count('events')).toBe(0);
  });
});

import { parseWebhookEvent } from '../../shared/domain/parseWebhookEvent';
import { parseOccurredAt } from '../../shared/utils/helpers/webhook';

const base = {
  event_id: 'r1-e1',
  run_id: 'r1',
  occurred_at: '2026-01-15T23:52:07.000Z',
};
const valid: Record<string, Record<string, unknown>> = {
  'call.queued': {
    ...base,
    type: 'call.queued',
    call_id: 'c1',
    data: { from: '+15550100000', queue: 'support' },
  },
  'call.ringing': {
    ...base,
    type: 'call.ringing',
    call_id: 'c1',
    agent_id: 'a1',
  },
  'call.answered': {
    ...base,
    type: 'call.answered',
    call_id: 'c1',
    agent_id: 'a1',
  },
  'call.ended': {
    ...base,
    type: 'call.ended',
    call_id: 'c1',
    data: { reason: 'abandoned' },
  },
  'agent.status_changed': {
    ...base,
    type: 'agent.status_changed',
    agent_id: 'a1',
    data: { status: 'break', name: 'Agent 1' },
  },
};

const parse = (body: unknown) =>
  parseWebhookEvent(
    Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))
  );
const reasonOf = (body: unknown) => {
  const result = parse(body);
  return result.ok ? 'ok' : result.reason;
};

describe('parseWebhookEvent', () => {
  it.each(Object.keys(valid))('accepts a valid %s event', type => {
    const result = parse(valid[type]);
    expect(result).toMatchObject({
      ok: true,
      known: true,
      event: {
        type,
        eventId: 'r1-e1',
        runId: 'r1',
        occurredAtMs: Date.parse(base.occurred_at),
      },
    });
  });

  it('keeps the raw payload, including unknown extra fields', () => {
    const result = parse({
      ...valid['call.answered'],
      extra: { nested: true },
    });
    expect(result.ok && result.known && result.event.payload.extra).toEqual({
      nested: true,
    });
  });

  it('accepts call.answered without a data object, as the simulator sends it', () => {
    expect(reasonOf(valid['call.answered'])).toBe('ok');
    expect(reasonOf({ ...valid['call.answered'], data: {} })).toBe('ok');
  });

  it.each([
    ['invalid JSON', '{not json', 'invalid_json'],
    ['empty body', '', 'invalid_json'],
    ['array', [], 'not_an_object'],
    ['null', 'null', 'not_an_object'],
    ['string', '"text"', 'not_an_object'],
    ['number', '42', 'not_an_object'],
  ])('rejects %s', (_case, body, reason) => {
    expect(reasonOf(body)).toBe(reason);
  });

  it.each([
    ['event_id', { event_id: undefined }, 'missing_field:event_id'],
    ['event_id as number', { event_id: 123 }, 'invalid_value:event_id'],
    ['blank event_id', { event_id: '   ' }, 'missing_field:event_id'],
    [
      'oversized event_id',
      { event_id: 'e'.repeat(256) },
      'invalid_value:event_id',
    ],
    ['run_id', { run_id: undefined }, 'missing_field:run_id'],
    ['type', { type: undefined }, 'missing_field:type'],
    ['empty type', { type: '' }, 'missing_field:type'],
    ['occurred_at', { occurred_at: undefined }, 'missing_field:occurred_at'],
    ['data as string', { data: 'x' }, 'invalid_value:data'],
    ['call_id as number', { call_id: 7 }, 'invalid_value:call_id'],
  ])('envelope: rejects missing/invalid %s', (_case, override, reason) => {
    expect(reasonOf({ ...valid['call.answered'], ...override })).toBe(reason);
  });

  it.each([
    ['call.queued', { call_id: undefined }, 'missing_field:call_id'],
    ['call.queued', { data: undefined }, 'missing_field:data.from'],
    ['call.queued', { data: { from: '+1' } }, 'missing_field:data.queue'],
    [
      'call.queued',
      { data: { from: 5, queue: 'q' } },
      'invalid_value:data.from',
    ],
    ['call.ringing', { agent_id: undefined }, 'missing_field:agent_id'],
    ['call.answered', { agent_id: null }, 'missing_field:agent_id'],
    ['call.ended', { data: {} }, 'missing_field:data.reason'],
    [
      'call.ended',
      { data: { reason: 'dropped' } },
      'invalid_value:data.reason',
    ],
    ['agent.status_changed', { agent_id: undefined }, 'missing_field:agent_id'],
    [
      'agent.status_changed',
      { data: { name: 'A' } },
      'missing_field:data.status',
    ],
    [
      'agent.status_changed',
      { data: { status: 'lunch' } },
      'invalid_value:data.status',
    ],
    [
      'agent.status_changed',
      { data: { status: 'break', name: 9 } },
      'invalid_value:data.name',
    ],
  ])('%s: rejects %j', (type, override, reason) => {
    expect(reasonOf({ ...valid[type], ...override })).toBe(reason);
  });

  it('reads ids from a rejected body for the delivery log', () => {
    expect(parse({ ...valid['call.ended'], data: { reason: 'x' } })).toEqual({
      ok: false,
      reason: 'invalid_value:data.reason',
      ids: { runId: 'r1', eventId: 'r1-e1', type: 'call.ended' },
    });
  });

  describe('unknown types', () => {
    it('reports a well-formed unknown type as known: false', () => {
      expect(parse({ ...base, type: 'call.transferred' })).toEqual({
        ok: true,
        known: false,
        ids: { runId: 'r1', eventId: 'r1-e1', type: 'call.transferred' },
      });
    });

    it('still rejects an unknown type with a malformed envelope', () => {
      expect(
        reasonOf({ ...base, type: 'call.transferred', occurred_at: 'nope' })
      ).toBe('bad_occurred_at');
    });
  });
});

describe('parseOccurredAt', () => {
  it.each([
    ['2026-01-15T23:52:07.000Z', Date.UTC(2026, 0, 15, 23, 52, 7)],
    ['2026-01-15T23:52:07Z', Date.UTC(2026, 0, 15, 23, 52, 7)],
    ['2026-01-15T23:52:07.0005Z', Date.UTC(2026, 0, 15, 23, 52, 7)],
    ['2026-01-16T05:22:07+05:30', Date.UTC(2026, 0, 15, 23, 52, 7)],
    ['2024-02-29T00:00:00Z', Date.UTC(2024, 1, 29)],
  ])('parses %s', (value, expected) => {
    expect(parseOccurredAt(value)).toBe(expected);
  });

  it.each([
    'yesterday',
    '',
    '2026-02-30T10:00:00Z',
    '2025-02-29T00:00:00Z',
    '2026-13-01T00:00:00Z',
    '2026-01-15T24:00:00Z',
    '2026-01-15T23:52:07',
    '2026-01-15',
    '2026-01-15 23:52:07Z',
    '2026-01-15T23:52:07+25:00',
    1768521127000,
    null,
  ])('rejects %j', value => {
    expect(parseOccurredAt(value)).toBeNull();
  });
});

import { createHmac } from 'crypto';
import { Express } from 'express';
import request from 'supertest';
import { PostOptions } from '../interfaces/helpers';

// Secret setupEnv gives the default account
export const TEST_SECRET = 'test-secret';

// X-Signature value for a body, as the vendor computes it
export const sign = (body: string, secret = TEST_SECRET) =>
  `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

// POSTs a body exactly as given (string bytes), signed like the vendor
export const postWebhook = (
  app: Express,
  body: unknown,
  options: PostOptions = {}
) => {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  const req = request(app).post(options.path ?? '/webhooks/calls');
  const signature =
    options.signature === undefined
      ? sign(raw, options.secret)
      : options.signature;
  if (signature !== null) req.set('X-Signature', signature);
  if (options.contentType !== null)
    req.set('Content-Type', options.contentType ?? 'application/json');
  return req.send(raw);
};

// A valid call.answered body with a fresh event id, overridable per test
let counter = 0;
export const callEvent = (overrides: Record<string, unknown> = {}) => ({
  event_id: `r1-e${++counter}`,
  run_id: 'r1',
  type: 'call.answered',
  occurred_at: '2026-01-15T23:52:07.000Z',
  call_id: 'r1-c1',
  agent_id: 'r1-a1',
  ...overrides,
});

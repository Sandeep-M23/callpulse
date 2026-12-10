import request from 'supertest';

jest.mock('../../shared/models', () => ({
  sequelize: { authenticate: jest.fn().mockResolvedValue(undefined) },
}));

import { createApp } from '../../apis/app';
import { sequelize } from '../../shared/models';

describe('GET /health', () => {
  const app = createApp();

  it('returns ok when the database is reachable', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('returns 503 when the database is unreachable', async () => {
    (sequelize.authenticate as jest.Mock).mockRejectedValueOnce(
      new Error('down')
    );
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Route not found');
  });
});

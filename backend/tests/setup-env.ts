// Runs before every test file. Forced (not defaulted) so tests can never
// point at, and truncate, a development database set in the shell or .env.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgres://callpulse:callpulse@localhost:54329/callpulse_test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.WEBHOOK_SECRET = 'test-secret';
process.env.MIGRATE_ON_START = 'false';
// Tests start their own projector when they need one.
process.env.PROJECTOR_ENABLED = 'false';

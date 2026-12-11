// Runs before every test file; forced, not defaulted, so tests can never truncate a development database
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgres://callpulse:callpulse@localhost:54329/callpulse_test';

// Test environment for every module that reads env
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.WEBHOOK_SECRET = 'test-secret';
process.env.MIGRATE_ON_START = 'false';
// Tests start their own projector when they need one
process.env.PROJECTOR_ENABLED = 'false';
// Tests never call the real AI provider
process.env.GEMINI_API_KEY = '';

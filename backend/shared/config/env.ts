import 'dotenv/config';
import { required } from '../utils/helpers/env';

// Typed settings read once from the environment; dbTimeoutMs stays under the vendor's 3 s timeout so we answer 503 first
export const env = {
  nodeEnv: process.env.NODE_ENV || 'local',
  port: Number(process.env.PORT) || 5000,
  projectName: process.env.PROJECT_NAME || 'callpulse-backend',
  databaseUrl: required('DATABASE_URL'),
  dbSsl: process.env.DB_SSL === 'true',
  dbTimeoutMs: Number(process.env.DB_TIMEOUT_MS) || 2000,
  migrateOnStart: process.env.MIGRATE_ON_START === 'true',
  projectorEnabled: process.env.PROJECTOR_ENABLED !== 'false',
  projectorPollMs: Number(process.env.PROJECTOR_POLL_MS) || 5000,
  projectorIdleAfterMs: Number(process.env.PROJECTOR_IDLE_AFTER_MS) || 600_000,
  webhookSecret: required('WEBHOOK_SECRET'),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  debugMode: process.env.DEBUG_MODE === 'true',
  trustProxy: process.env.TRUST_PROXY === 'true',
};

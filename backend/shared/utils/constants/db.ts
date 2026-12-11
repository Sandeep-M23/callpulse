// Advisory lock key for migrations; any constant works as long as every instance uses it
export const MIGRATION_LOCK_KEY = 4_270_311;

// Sequelize errors that mean the database is unavailable, not that the statement is wrong
export const DB_UNAVAILABLE_ERRORS = new Set([
  'SequelizeConnectionError',
  'SequelizeConnectionRefusedError',
  'SequelizeConnectionTimedOutError',
  'SequelizeConnectionAcquireTimeoutError',
  'SequelizeHostNotFoundError',
  'SequelizeHostNotReachableError',
  'SequelizeAccessDeniedError',
]);

// Postgres SQLSTATEs with the same meaning: statement timeout, shutdown, too many connections, connection failures
export const DB_UNAVAILABLE_CODES = new Set([
  '57014',
  '57P01',
  '57P03',
  '53300',
  '08000',
  '08003',
  '08006',
]);

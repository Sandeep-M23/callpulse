// Sequelize wrappers and Postgres SQLSTATEs that mean "database unavailable
// or too slow right now", as opposed to a bug in the statement itself.
const DB_UNAVAILABLE_ERRORS = new Set([
  'SequelizeConnectionError',
  'SequelizeConnectionRefusedError',
  'SequelizeConnectionTimedOutError',
  'SequelizeConnectionAcquireTimeoutError',
  'SequelizeHostNotFoundError',
  'SequelizeHostNotReachableError',
  'SequelizeAccessDeniedError',
]);
const DB_UNAVAILABLE_CODES = new Set([
  '57014', // query_canceled (statement_timeout)
  '57P01', // admin_shutdown
  '57P03', // cannot_connect_now
  '53300', // too_many_connections
  '08000',
  '08003',
  '08006',
]);

export const isDbUnavailable = (err: any): boolean =>
  DB_UNAVAILABLE_ERRORS.has(err?.name) ||
  DB_UNAVAILABLE_CODES.has(err?.parent?.code ?? err?.original?.code);

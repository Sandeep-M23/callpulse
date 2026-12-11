import { DB_UNAVAILABLE_CODES, DB_UNAVAILABLE_ERRORS } from '../constants/db';

// True when the error means the database is down or too slow, so callers can answer 503 or pause
export const isDbUnavailable = (err: any): boolean =>
  DB_UNAVAILABLE_ERRORS.has(err?.name) ||
  DB_UNAVAILABLE_CODES.has(err?.parent?.code ?? err?.original?.code);

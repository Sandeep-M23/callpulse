import { Request, Response, NextFunction } from 'express';
import createError, { HttpError } from 'http-errors';
import { logger } from '../../shared/config/logger';

// Sequelize wrappers and Postgres SQLSTATEs that mean "database unavailable
// or too slow right now": answer 503 so callers (the vendor) retry.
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

const isDbUnavailable = (err: any) =>
  DB_UNAVAILABLE_ERRORS.has(err?.name) ||
  DB_UNAVAILABLE_CODES.has(err?.parent?.code ?? err?.original?.code);

export const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(createError.NotFound('Route not found'));
};

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  const dbUnavailable = isDbUnavailable(err);
  // body-parser errors (invalid JSON, oversized body) carry their own status.
  const status: number = dbUnavailable
    ? 503
    : err instanceof HttpError || typeof err?.status === 'number'
      ? err.status
      : 500;

  logger.log(
    status >= 500 ? 'error' : 'warn',
    err?.message || 'Request failed',
    {
      status,
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      controller: err?.controller,
      ...(status >= 500 && { stack: err?.stack }),
    }
  );

  if (status === 503) {
    res.setHeader('Retry-After', '1');
  }

  res.status(status).json({
    status,
    message: dbUnavailable
      ? 'Service temporarily unavailable'
      : status < 500
        ? err.message
        : 'Internal server error',
    data: null,
  });
};

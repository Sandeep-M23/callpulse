import { NextFunction, Request, Response } from 'express';
import { HttpError } from 'http-errors';
import { logger } from '../../shared/config/logger';
import { isDbUnavailable } from '../../shared/utils/helpers/db';

// Turns any thrown error into the standard JSON response
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Too late to change the response; let Express close it
  if (res.headersSent) {
    return next(err);
  }

  // Database outages are 503, HTTP errors keep their status, anything else is 500
  const dbUnavailable = isDbUnavailable(err);
  const status: number = dbUnavailable
    ? 503
    : err instanceof HttpError || typeof err?.status === 'number'
      ? err.status
      : 500;

  // 5xx logged as errors with the stack, 4xx as warnings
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

  // Ask the caller to retry shortly when the database is down
  if (status === 503) {
    res.setHeader('Retry-After', '1');
  }

  // Client errors show their message; server errors stay generic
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

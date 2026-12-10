import { Request, Response, NextFunction } from 'express';
import createError, { HttpError } from 'http-errors';
import { logger } from '../../shared/config/logger';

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

  // body-parser errors (invalid JSON, oversized body) carry their own status.
  const status: number =
    err instanceof HttpError || typeof err?.status === 'number'
      ? err.status
      : 500;
  const expose = status < 500;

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

  res.status(status).json({
    status,
    message: expose ? err.message : 'Internal server error',
    data: null,
  });
};

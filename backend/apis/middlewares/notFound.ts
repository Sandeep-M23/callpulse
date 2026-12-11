import { NextFunction, Request, Response } from 'express';
import createError from 'http-errors';

// Any route nothing else matched becomes a 404
export const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(createError.NotFound('Route not found'));
};

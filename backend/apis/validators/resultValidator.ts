import { NextFunction, Request, Response } from 'express';
import { ValidationError, validationResult } from 'express-validator';
import createError from 'http-errors';

// Ends the chain with a 400 listing every failed check
export const validateResult = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages: string[] = errors
      .array()
      .map((error: ValidationError) => error.msg);
    return next(createError.BadRequest(errorMessages.join(', ')));
  }

  next();
};

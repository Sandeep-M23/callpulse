import { NextFunction, Request, Response } from 'express';
import createError from 'http-errors';
import { validationResult, ValidationError } from 'express-validator';

// 400 rather than the starter's 422: the vendor contract treats any
// malformed request as a Bad Request.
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

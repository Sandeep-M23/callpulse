import { NextFunction, Request, Response } from 'express';
import {
  ResponseObject,
  ResponsePayload,
} from '../../interfaces/helpers/httpResponse';

// Forwards async controller errors to the error handler, tagged with the controller name
export const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<any>,
  controllerName: string
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await handler(req, res, next);
    } catch (error: any) {
      error.controller = controllerName;
      next(error);
    }
  };
};

// Builds the standard { status, message, data } response body
export const httpResponse = ({
  status = 200,
  message = 'Success',
  data = null,
}: ResponsePayload): ResponseObject => {
  return { status, message, data };
};

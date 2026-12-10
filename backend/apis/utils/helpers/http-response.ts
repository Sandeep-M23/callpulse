import { Request, Response, NextFunction } from 'express';
import {
  ResponseObject,
  ResponsePayload,
} from '../../interfaces/helpers/http-response';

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

export const httpResponse = ({
  status = 200,
  message = 'Success',
  data = null,
}: ResponsePayload): ResponseObject => {
  return { status, message, data };
};

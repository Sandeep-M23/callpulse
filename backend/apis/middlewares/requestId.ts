import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { REQUEST_ID_HEADER } from '../utils/constants/server';

// Reuses the caller's x-request-id or makes one, and echoes it on the response
export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const incomingId = req.headers[REQUEST_ID_HEADER];
  const id =
    typeof incomingId === 'string' && incomingId ? incomingId : randomUUID();

  req.requestId = id;
  res.setHeader(REQUEST_ID_HEADER, id);
  next();
};

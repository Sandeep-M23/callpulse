import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';

declare module 'express' {
  interface Request {
    requestId?: string;
  }
}

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const incomingId = req.headers['x-request-id'];
  const id =
    typeof incomingId === 'string' && incomingId ? incomingId : randomUUID();
  req.requestId = id;
  res.setHeader('x-request-id', id);
  next();
};

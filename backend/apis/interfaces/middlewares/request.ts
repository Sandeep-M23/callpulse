import { DeliveryMeta } from '../../../shared/interfaces/eventStore';

// State the webhook middlewares build up on the request
export interface WebhookContext {
  accountId: string | null;
  secret: string | null;
  rawBody: Buffer;
  delivery: DeliveryMeta;
}

// Adds req.webhook and req.requestId to Express requests
declare module 'express' {
  interface Request {
    webhook?: WebhookContext;
    requestId?: string;
  }
}

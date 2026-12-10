import { DeliveryMeta } from '../../../shared/interfaces/event-store';

export interface WebhookContext {
  /** Resolved tenant; null until webhook-account has validated it. */
  accountId: string | null;
  secret: string | null;
  rawBody: Buffer;
  delivery: DeliveryMeta;
}

declare module 'express' {
  interface Request {
    webhook?: WebhookContext;
  }
}

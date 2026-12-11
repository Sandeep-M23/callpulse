import { DeliveryMeta } from './eventStore';
import { WebhookOutcome } from './webhookEvent';

// One webhook_logs row: the outcome of a delivery plus whatever ids could be read
export interface WebhookLogEntry {
  accountId: string | null;
  outcome: WebhookOutcome;
  httpStatus: number;
  reason?: string | null;
  runId?: string | null;
  eventId?: string | null;
  eventType?: string | null;
  eventPk?: number | null;
  payloadConflict?: boolean;
  delivery: DeliveryMeta;
}

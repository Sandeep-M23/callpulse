import { WebhookEvent } from './webhookEvent';

// Facts about one HTTP delivery, recorded in webhook_logs
export interface DeliveryMeta {
  requestId: string;
  bodySha256: string | null;
  bodyBytes: number;
  sourceIp: string | null;
  userAgent: string | null;
  startedAt: number;
}

// What the event store needs to accept one event
export interface AppendInput {
  accountId: string;
  event: WebhookEvent;
  delivery: DeliveryMeta;
}

// Whether the event was new or a duplicate, and its stored row id
export interface AppendResult {
  outcome: 'accepted' | 'duplicate';
  eventPk: number;
  payloadConflict: boolean;
}

// The durable accept: one Postgres transaction today, a Kafka produce at scale
export interface EventStore {
  append(input: AppendInput): Promise<AppendResult>;
}

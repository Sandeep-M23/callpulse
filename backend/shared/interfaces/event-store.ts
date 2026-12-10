import { WebhookEvent } from './webhook-event';

/** Facts about one HTTP delivery, recorded in webhook_logs. */
export interface DeliveryMeta {
  requestId: string;
  bodySha256: string | null;
  bodyBytes: number;
  sourceIp: string | null;
  userAgent: string | null;
  startedAt: number;
}

export interface AppendInput {
  accountId: string;
  event: WebhookEvent;
  delivery: DeliveryMeta;
}

export interface AppendResult {
  outcome: 'accepted' | 'duplicate';
  eventPk: number;
  /** A duplicate event_id whose body differs from the stored one. */
  payloadConflict: boolean;
}

/**
 * The durable accept. Today: one Postgres transaction that stores the event
 * (which is also the projection job) and its delivery log row. At scale: a
 * Kafka produce with acks=all. Callers only depend on this contract.
 */
export interface EventStore {
  append(input: AppendInput): Promise<AppendResult>;
}

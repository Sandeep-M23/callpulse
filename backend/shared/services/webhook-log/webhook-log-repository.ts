import { Transaction } from 'sequelize';
import { sequelize } from '../../config/db';
import { DeliveryMeta } from '../../interfaces/event-store';
import { WebhookOutcome } from '../../interfaces/webhook-event';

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

export const insertWebhookLog = async (
  entry: WebhookLogEntry,
  transaction?: Transaction
): Promise<void> => {
  const { delivery } = entry;
  await sequelize.query(
    `INSERT INTO webhook_logs
       (request_id, account_id, outcome, http_status, reason, run_id, event_id,
        event_type, event_pk, payload_conflict, body_sha256, body_bytes,
        source_ip, user_agent, duration_ms)
     VALUES
       (:requestId, :accountId, :outcome, :httpStatus, :reason, :runId, :eventId,
        :eventType, :eventPk, :payloadConflict, :bodySha256, :bodyBytes,
        :sourceIp, :userAgent, :durationMs)`,
    {
      replacements: {
        requestId: delivery.requestId,
        accountId: entry.accountId,
        outcome: entry.outcome,
        httpStatus: entry.httpStatus,
        reason: entry.reason ?? null,
        runId: entry.runId ?? null,
        eventId: entry.eventId ?? null,
        eventType: entry.eventType ?? null,
        eventPk: entry.eventPk ?? null,
        payloadConflict: entry.payloadConflict ?? false,
        bodySha256: delivery.bodySha256,
        bodyBytes: delivery.bodyBytes,
        sourceIp: delivery.sourceIp,
        userAgent: delivery.userAgent,
        durationMs: Date.now() - delivery.startedAt,
      },
      transaction,
    }
  );
};

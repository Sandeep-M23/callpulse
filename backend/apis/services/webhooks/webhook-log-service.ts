import { logger } from '../../../shared/config/logger';
import {
  insertWebhookLog,
  WebhookLogEntry,
} from '../../../shared/services/webhook-log/webhook-log-repository';

/**
 * Logs a delivery that never reached the event store (rejected or ignored).
 * Best effort: a failed write is reported to stdout and never changes the
 * response the vendor gets.
 */
export const recordDeliveryOutsideStore = async (entry: WebhookLogEntry) => {
  try {
    await insertWebhookLog(entry);
  } catch (error) {
    logger.error('Failed to write webhook log', {
      requestId: entry.delivery.requestId,
      outcome: entry.outcome,
      reason: entry.reason,
      error: error instanceof Error ? error.message : error,
    });
  }
};

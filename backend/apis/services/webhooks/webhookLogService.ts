import { logger } from '../../../shared/config/logger';
import { insertWebhookLog } from '../../../shared/services/webhookLog/webhookLogRepository';
import { WebhookLogEntry } from '../../../shared/interfaces/webhookLog';
import { errorMessage } from '../../../shared/utils/helpers/errors';

// Logs a delivery that never reached the event store; best effort, a failed write never changes the vendor's response
export const recordDeliveryOutsideStore = async (entry: WebhookLogEntry) => {
  try {
    await insertWebhookLog(entry);
  } catch (error) {
    logger.error('Failed to write webhook log', {
      requestId: entry.delivery.requestId,
      outcome: entry.outcome,
      reason: entry.reason,
      error: errorMessage(error),
    });
  }
};

import { Request, Response } from 'express';
import { logger } from '../../../shared/config/logger';
import { RejectOptions } from '../../interfaces/helpers/webhookResponse';
import { recordDeliveryOutsideStore } from '../../services/webhooks/webhookLogService';
import { httpResponse } from './httpResponse';

// Answers a delivery that is not stored (rejected or ignored), after logging it and writing its webhook_logs row
export const respondWithoutStoring = async (
  req: Request,
  res: Response,
  { status, outcome, reason, message, ids = {} }: RejectOptions
) => {
  const context = req.webhook!;

  // Rejections warn, ignored types are info
  logger.log(status >= 400 ? 'warn' : 'info', 'Webhook not stored', {
    requestId: context.delivery.requestId,
    accountId: context.accountId,
    status,
    outcome,
    reason,
    runId: ids.runId,
    eventId: ids.eventId,
  });

  // Best-effort delivery log
  await recordDeliveryOutsideStore({
    accountId: context.accountId,
    outcome,
    httpStatus: status,
    reason,
    runId: ids.runId,
    eventId: ids.eventId,
    eventType: ids.type,
    delivery: context.delivery,
  });

  return res
    .status(status)
    .json(httpResponse({ status, message, data: { reason } }));
};

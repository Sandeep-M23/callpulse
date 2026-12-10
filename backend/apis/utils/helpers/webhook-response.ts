import { Request, Response } from 'express';
import {
  PartialEventIds,
  WebhookOutcome,
} from '../../../shared/interfaces/webhook-event';
import { logger } from '../../../shared/config/logger';
import { recordDeliveryOutsideStore } from '../../services/webhooks/webhook-log-service';
import { httpResponse } from './http-response';

interface RejectOptions {
  status: number;
  outcome: WebhookOutcome;
  reason: string;
  message: string;
  ids?: PartialEventIds;
}

/** Logs a delivery that is not stored (rejected or ignored) and answers it. */
export const respondWithoutStoring = async (
  req: Request,
  res: Response,
  { status, outcome, reason, message, ids = {} }: RejectOptions
) => {
  const context = req.webhook!;
  logger.log(status >= 400 ? 'warn' : 'info', 'Webhook not stored', {
    requestId: context.delivery.requestId,
    accountId: context.accountId,
    status,
    outcome,
    reason,
    runId: ids.runId,
    eventId: ids.eventId,
  });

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

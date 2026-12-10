import { Request, Response } from 'express';
import { parseWebhookEvent } from '../../../shared/domain/parse-webhook-event';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';
import { ingestEvent } from '../../services/webhooks/ingest-service';
import { asyncHandler, httpResponse } from '../../utils/helpers/http-response';
import { respondWithoutStoring } from '../../utils/helpers/webhook-response';

// Reached only after webhook-body, webhook-account and webhook-signature.
export const receiveCallEvent = asyncHandler(
  async (req: Request, res: Response) => {
    const context = req.webhook!;
    const parsed = parseWebhookEvent(context.rawBody);

    if (!parsed.ok) {
      return respondWithoutStoring(req, res, {
        status: 400,
        outcome: WEBHOOK_OUTCOMES.REJECTED_INVALID,
        reason: parsed.reason,
        message: 'Malformed event',
        ids: parsed.ids,
      });
    }

    if (!parsed.known) {
      return respondWithoutStoring(req, res, {
        status: 202,
        outcome: WEBHOOK_OUTCOMES.IGNORED_UNKNOWN_TYPE,
        reason: 'unknown_type',
        message: 'Event type ignored',
        ids: parsed.ids,
      });
    }

    const result = await ingestEvent({
      accountId: context.accountId as string,
      event: parsed.event,
      delivery: context.delivery,
    });

    return res.status(200).json(
      httpResponse({
        message: result.outcome,
        data: {
          event_id: parsed.event.eventId,
          duplicate: result.outcome === 'duplicate',
        },
      })
    );
  },
  'receiveCallEvent'
);

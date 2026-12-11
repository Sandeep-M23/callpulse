import { Request, Response } from 'express';
import { parseWebhookEvent } from '../../../shared/domain/parseWebhookEvent';
import { WEBHOOK_OUTCOMES } from '../../../shared/utils/constants/webhook';
import { ingestEvent } from '../../services/webhooks/ingestService';
import { asyncHandler, httpResponse } from '../../utils/helpers/httpResponse';
import { respondWithoutStoring } from '../../utils/helpers/webhookResponse';

// POST /webhooks/calls: reached only after the body, account and signature middlewares pass
export const receiveCallEvent = asyncHandler(
  async (req: Request, res: Response) => {
    const context = req.webhook!;
    const parsed = parseWebhookEvent(context.rawBody);

    // Malformed bodies are 400 and not stored
    if (!parsed.ok) {
      return respondWithoutStoring(req, res, {
        status: 400,
        outcome: WEBHOOK_OUTCOMES.REJECTED_INVALID,
        reason: parsed.reason,
        message: 'Malformed event',
        ids: parsed.ids,
      });
    }

    // Valid but unknown types are acknowledged with 202 and not stored
    if (!parsed.known) {
      return respondWithoutStoring(req, res, {
        status: 202,
        outcome: WEBHOOK_OUTCOMES.IGNORED_UNKNOWN_TYPE,
        reason: 'unknown_type',
        message: 'Event type ignored',
        ids: parsed.ids,
      });
    }

    // Store the event and answer 200, flagging duplicates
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

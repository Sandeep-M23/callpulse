import { createHash } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import {
  WEBHOOK_BODY_LIMIT,
  WEBHOOK_OUTCOMES,
} from '../../shared/utils/constants/webhook';
import { rawParser } from '../utils/helpers/rawParser';
import { respondWithoutStoring } from '../utils/helpers/webhookResponse';

// Reads the raw body and starts the delivery record the later webhook steps fill in
export const webhookBody = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Delivery facts known before the body is read
  const declaredLength = Number(req.headers['content-length']);
  req.webhook = {
    accountId: null,
    secret: null,
    rawBody: Buffer.alloc(0),
    delivery: {
      requestId: req.requestId as string,
      bodySha256: null,
      bodyBytes: Number.isFinite(declaredLength) ? declaredLength : 0,
      sourceIp: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
      startedAt: Date.now(),
    },
  };

  rawParser(req, res, (error?: any) => {
    // Oversized bodies are answered 413 and logged
    if (error?.type === 'entity.too.large') {
      return respondWithoutStoring(req, res, {
        status: 413,
        outcome: WEBHOOK_OUTCOMES.REJECTED_INVALID,
        reason: 'payload_too_large',
        message: `Body exceeds ${WEBHOOK_BODY_LIMIT}`,
      }).catch(next);
    }
    if (error) return next(error);

    // Keep the exact bytes and their hash for signature checks and dedupe
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const context = req.webhook!;
    context.rawBody = rawBody;
    context.delivery.bodyBytes = rawBody.length;
    context.delivery.bodySha256 = createHash('sha256')
      .update(rawBody)
      .digest('hex');
    next();
  });
};

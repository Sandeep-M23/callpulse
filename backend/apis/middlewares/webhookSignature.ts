import { NextFunction, Request, Response } from 'express';
import { verifySignature } from '../../shared/domain/verifySignature';
import { WEBHOOK_OUTCOMES } from '../../shared/utils/constants/webhook';
import { respondWithoutStoring } from '../utils/helpers/webhookResponse';

// Verifies the signature before any parsing, so unauthenticated bodies are never interpreted
export const webhookSignature = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { rawBody, secret } = req.webhook!;
    const check = verifySignature(
      rawBody,
      req.headers['x-signature'],
      secret as string
    );

    // Bad or missing signatures are 401 and logged
    if (!check.ok) {
      return await respondWithoutStoring(req, res, {
        status: 401,
        outcome: WEBHOOK_OUTCOMES.REJECTED_SIGNATURE,
        reason: check.reason,
        message: 'Invalid signature',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

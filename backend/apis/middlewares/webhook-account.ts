import { NextFunction, Request, Response } from 'express';
import { accountDirectory } from '../../shared/services/account-directory';
import {
  ACCOUNT_ID_PATTERN,
  DEFAULT_ACCOUNT_ID,
  WEBHOOK_OUTCOMES,
} from '../../shared/utils/constants/webhook';
import { respondWithoutStoring } from '../utils/helpers/webhook-response';

/**
 * Resolves the tenant from the URL (/webhooks/calls → default account) and
 * loads its signing secret. Unknown accounts get 401, not 404, so responses
 * do not reveal which accounts exist.
 */
export const webhookAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const accountId = req.params.accountId ?? DEFAULT_ACCOUNT_ID;
    const secret = ACCOUNT_ID_PATTERN.test(accountId)
      ? await accountDirectory.getWebhookSecret(accountId)
      : null;

    if (!secret) {
      return await respondWithoutStoring(req, res, {
        status: 401,
        outcome: WEBHOOK_OUTCOMES.REJECTED_SIGNATURE,
        reason: 'unknown_account',
        message: 'Invalid signature',
      });
    }

    req.webhook!.accountId = accountId;
    req.webhook!.secret = secret;
    next();
  } catch (error) {
    next(error);
  }
};

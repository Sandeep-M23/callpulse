import { NextFunction, Request, Response } from 'express';
import { accountDirectory } from '../../shared/services/accountDirectory';
import {
  ACCOUNT_ID_PATTERN,
  DEFAULT_ACCOUNT_ID,
} from '../../shared/utils/constants/account';
import { WEBHOOK_OUTCOMES } from '../../shared/utils/constants/webhook';
import { respondWithoutStoring } from '../utils/helpers/webhookResponse';

// Resolves the tenant from the URL and loads its signing secret
export const webhookAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // /webhooks/calls has no accountId and means the default account
    const accountId = req.params.accountId ?? DEFAULT_ACCOUNT_ID;
    const secret = ACCOUNT_ID_PATTERN.test(accountId)
      ? await accountDirectory.getWebhookSecret(accountId)
      : null;

    // Unknown accounts get 401, not 404, so responses do not reveal which accounts exist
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

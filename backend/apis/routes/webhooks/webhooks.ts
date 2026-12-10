import { Router } from 'express';
import * as webhookController from '../../controllers/webhooks/webhooks';
import { webhookAccount } from '../../middlewares/webhook-account';
import { webhookBody } from '../../middlewares/webhook-body';
import { webhookSignature } from '../../middlewares/webhook-signature';

const router = Router();

// /webhooks/calls is the default account (the vendor contract);
// /webhooks/:accountId/calls serves every other tenant.
router.post(
  ['/calls', '/:accountId/calls'],
  webhookBody,
  webhookAccount,
  webhookSignature,
  webhookController.receiveCallEvent
);

export default router;

import { Router } from 'express';
import * as webhookController from '../../controllers/webhooks/webhooks';
import { webhookAccount } from '../../middlewares/webhookAccount';
import { webhookBody } from '../../middlewares/webhookBody';
import { webhookSignature } from '../../middlewares/webhookSignature';

// Vendor webhooks, mounted under /webhooks
const router = Router();

// Default account: the vendor contract endpoint
router.post(
  '/calls',
  webhookBody,
  webhookAccount,
  webhookSignature,
  webhookController.receiveCallEvent
);

// Any other tenant, identified by the accountId in the path
router.post(
  '/:accountId/calls',
  webhookBody,
  webhookAccount,
  webhookSignature,
  webhookController.receiveCallEvent
);

export default router;

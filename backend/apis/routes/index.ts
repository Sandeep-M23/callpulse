import { Router } from 'express';
import webhooks from './webhooks/webhooks';

const router = Router();

router.use('/webhooks', webhooks);

export default router;

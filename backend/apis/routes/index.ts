import { Router } from 'express';
import runs from './runs/runs';
import stats from './stats/stats';
import webhooks from './webhooks/webhooks';

const router = Router();

router.use('/webhooks', webhooks);
router.use('/api', stats);
router.use('/api', runs);

export default router;

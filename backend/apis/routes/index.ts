import { Router } from 'express';
import runs from './runs/runs';
import stats from './stats/stats';
import webhooks from './webhooks/webhooks';

// Root router mounted by the app
const router = Router();

// Signed vendor call events: POST /webhooks/calls and /webhooks/:accountId/calls
router.use('/webhooks', webhooks);

// Dashboard read API: GET /api/stats, /api/runs, /api/runs/:runId/snapshot and /stream
router.use('/api', stats);
router.use('/api', runs);

export default router;

import { Router } from 'express';
import * as runsController from '../../controllers/runs/runs';
import { validateListRuns, validateRunParams } from '../../validators/runs';

// Read endpoints for runs, mounted under /api
const router = Router();

// List the account's runs
router.get('/runs', validateListRuns, runsController.getRuns);

// Live run list over server-sent events
router.get('/runs/stream', validateListRuns, runsController.streamRuns);

// Full current snapshot of one run
router.get(
  '/runs/:runId/snapshot',
  validateRunParams,
  runsController.getRunSnapshot
);

// Live updates for one run over server-sent events
router.get('/runs/:runId/stream', validateRunParams, runsController.streamRun);

export default router;

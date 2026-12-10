import { Router } from 'express';
import * as runsController from '../../controllers/runs/runs';
import { validateListRuns, validateRunParams } from '../../validators/runs';

const router = Router();

router.get('/runs', validateListRuns, runsController.getRuns);
router.get(
  '/runs/:runId/snapshot',
  validateRunParams,
  runsController.getRunSnapshot
);
router.get('/runs/:runId/stream', validateRunParams, runsController.streamRun);

export default router;

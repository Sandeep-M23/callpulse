import { Router } from 'express';
import * as statsController from '../../controllers/stats/stats';
import { validateStatsQuery } from '../../validators/stats';

// Stats endpoint, mounted under /api
const router = Router();

// Aggregate call stats for one run (the graded response shape)
router.get('/stats', validateStatsQuery, statsController.getStats);

export default router;

import { Router } from 'express';
import * as statsController from '../../controllers/stats/stats';
import { validateStatsQuery } from '../../validators/stats';

const router = Router();

router.get('/stats', validateStatsQuery, statsController.getStats);

export default router;

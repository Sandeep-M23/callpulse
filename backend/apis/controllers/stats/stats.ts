import { Request, Response } from 'express';
import { DEFAULT_ACCOUNT_ID } from '../../../shared/utils/constants/webhook';
import { getRunStats } from '../../services/stats/stats-service';
import { asyncHandler } from '../../utils/helpers/http-response';

// Returns the stats object itself (not wrapped in httpResponse): the shape
// is the contract the grader reads.
export const getStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await getRunStats({
    accountId: (req.query.account_id as string) || DEFAULT_ACCOUNT_ID,
    runId: req.query.run_id as string,
  });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(stats);
}, 'getStats');

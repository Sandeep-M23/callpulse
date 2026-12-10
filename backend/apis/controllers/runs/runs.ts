import { Request, Response } from 'express';
import { DEFAULT_ACCOUNT_ID } from '../../../shared/utils/constants/webhook';
import { runHub } from '../../services/live';
import { buildRunSnapshot, listRuns } from '../../services/runs/runs-service';
import { asyncHandler, httpResponse } from '../../utils/helpers/http-response';

const accountOf = (req: Request) =>
  (req.query.account_id as string) || DEFAULT_ACCOUNT_ID;

export const getRuns = asyncHandler(async (req: Request, res: Response) => {
  const runs = await listRuns(accountOf(req));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(httpResponse({ data: runs }));
}, 'getRuns');

export const getRunSnapshot = asyncHandler(
  async (req: Request, res: Response) => {
    const snapshot = await buildRunSnapshot(
      { accountId: accountOf(req), runId: req.params.runId },
      { catchUp: true }
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(httpResponse({ data: snapshot }));
  },
  'getRunSnapshot'
);

/** SSE: a full snapshot on connect, then after every change (coalesced). */
export const streamRun = asyncHandler(async (req: Request, res: Response) => {
  await runHub.subscribe(
    { accountId: accountOf(req), runId: req.params.runId },
    res
  );
}, 'streamRun');

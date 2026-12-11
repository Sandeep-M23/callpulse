import { Request, Response } from 'express';
import { runHub, runListHub } from '../../services/live';
import { buildRunSnapshot, listRuns } from '../../services/runs/runsService';
import { asyncHandler, httpResponse } from '../../utils/helpers/httpResponse';
import { accountOf } from '../../utils/helpers/request';

// GET /api/runs
export const getRuns = asyncHandler(async (req: Request, res: Response) => {
  const runs = await listRuns(accountOf(req));

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(httpResponse({ data: runs }));
}, 'getRuns');

// GET /api/runs/stream: SSE with the run list on connect, then whenever a run changes
export const streamRuns = asyncHandler(async (req: Request, res: Response) => {
  await runListHub.subscribe(accountOf(req), res);
}, 'streamRuns');

// GET /api/runs/:runId/snapshot, applying pending events first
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

// GET /api/runs/:runId/stream: SSE with a full snapshot on connect, then after every change
export const streamRun = asyncHandler(async (req: Request, res: Response) => {
  await runHub.subscribe(
    { accountId: accountOf(req), runId: req.params.runId },
    res
  );
}, 'streamRun');

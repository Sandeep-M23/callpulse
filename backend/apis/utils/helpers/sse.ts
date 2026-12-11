import { Response } from 'express';
import { RunRef } from '../../../shared/interfaces/liveBus';
import { RunSnapshot, RunSummary } from '../../../shared/interfaces/snapshot';

// Map key for one run's subscribers
export const runKey = ({ accountId, runId }: RunRef) =>
  `${accountId}\u0000${runId}`;

// Writes one snapshot as an SSE message; the id lets clients see the version
export const writeSnapshot = (res: Response, snapshot: RunSnapshot) =>
  res.write(
    `id: ${snapshot.version}\nevent: snapshot\ndata: ${JSON.stringify(snapshot)}\n\n`
  );

// Comment line that keeps an idle stream open
export const writeHeartbeat = (res: Response) => res.write(': ping\n\n');

// Tells EventSource how long to wait before reconnecting
export const writeRetry = (res: Response, retryMs: number) =>
  res.write(`retry: ${retryMs}\n\n`);

// Writes an account's run list as one SSE message
export const writeRunList = (res: Response, runs: RunSummary[]) =>
  res.write(`event: runs\ndata: ${JSON.stringify(runs)}\n\n`);

import { Response } from 'express';
import { LiveBus } from '../../../shared/interfaces/liveBus';
import { RunSummary } from '../../../shared/interfaces/snapshot';

// Dependencies and timings for the run list hub
export interface RunListHubOptions {
  bus: LiveBus;
  listRuns: (accountId: string) => Promise<RunSummary[]>;
  coalesceMs?: number;
  heartbeatMs?: number;
  retryMs?: number;
}

// Pushes an account's run list to its open dashboards
export interface RunListHub {
  subscribe(accountId: string, res: Response): Promise<void>;
  subscriberCount(): number;
  close(): void;
}

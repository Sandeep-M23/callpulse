import { Response } from 'express';
import { LiveBus, RunRef } from '../../../shared/interfaces/liveBus';
import { RunSnapshot } from '../../../shared/interfaces/snapshot';

// Dependencies and timings for the SSE hub
export interface RunHubOptions {
  bus: LiveBus;
  buildSnapshot: (
    run: RunRef,
    options: { catchUp: boolean }
  ) => Promise<RunSnapshot>;
  coalesceMs?: number;
  heartbeatMs?: number;
  retryMs?: number;
}

// Open dashboard streams for one run
export interface RunSubscribers {
  run: RunRef;
  clients: Set<Response>;
}

// Fans run changes out to SSE clients
export interface RunHub {
  subscribe(run: RunRef, res: Response): Promise<void>;
  subscriberCount(): number;
  close(): void;
}

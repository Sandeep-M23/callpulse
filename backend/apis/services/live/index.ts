import { liveBus } from '../../../shared/services/liveBus';
import { buildRunSnapshot, listRuns } from '../runs/runsService';
import { createRunHub } from './runHub';
import { createRunListHub } from './runListHub';

// Shared SSE hub wired to the in-process live bus
export const runHub = createRunHub({
  bus: liveBus,
  buildSnapshot: buildRunSnapshot,
});

// Shared run list hub wired to the same bus
export const runListHub = createRunListHub({
  bus: liveBus,
  listRuns,
});

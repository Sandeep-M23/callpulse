import { liveBus } from '../../../shared/services/live-bus';
import { buildRunSnapshot } from '../runs/runs-service';
import { createRunHub } from './run-hub';

export const runHub = createRunHub({
  bus: liveBus,
  buildSnapshot: buildRunSnapshot,
});

import { execFileSync } from 'child_process';
import path from 'path';

export const SIMULATOR_PATH = path.resolve(
  __dirname,
  '../../../simulator/sim.mjs'
);

export interface SimFixture {
  check: string;
  seed: number;
  runId: string;
  /** Request bodies in delivery order, duplicates and shuffles included. */
  bodies: string[];
  /** Flat expected stats, keyed like the simulator ("agents.available"). */
  expected: Record<string, number>;
}

/** The grader's own plans and answers for every check, seeds 1..seeds. */
export const loadSimulatorFixtures = (seeds: number): SimFixture[] =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        path.join(__dirname, 'generate-sim-fixtures.mjs'),
        SIMULATOR_PATH,
        String(seeds),
      ],
      { maxBuffer: 256 * 1024 * 1024 }
    ).toString()
  );

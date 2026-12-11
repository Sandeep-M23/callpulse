import { execFileSync } from 'child_process';
import path from 'path';
import { SimFixture } from '../interfaces/helpers';

// The grader's simulator, next to the backend
export const SIMULATOR_PATH = path.resolve(
  __dirname,
  '../../../simulator/sim.mjs'
);

// The grader's own plans and answers for every check, seeds 1..seeds
export const loadSimulatorFixtures = (seeds: number): SimFixture[] =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        path.join(__dirname, 'generateSimFixtures.mjs'),
        SIMULATOR_PATH,
        String(seeds),
      ],
      { maxBuffer: 256 * 1024 * 1024 }
    ).toString()
  );

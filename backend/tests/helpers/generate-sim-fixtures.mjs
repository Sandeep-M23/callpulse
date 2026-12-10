// Prints the simulator's own delivery plans and expected stats as JSON, for
// every check and seeds 1..N. Run as a child process because sim.mjs is ESM.
//   node generate-sim-fixtures.mjs <path/to/sim.mjs> <seeds>
import { pathToFileURL } from 'node:url';

const [simPath, seedArg] = process.argv.slice(2);
const { CHECKS, build } = await import(pathToFileURL(simPath).href);
const names = Object.keys(CHECKS);
const seeds = Number(seedArg);

const fixtures = [];
for (const name of names) {
  for (let seed = 1; seed <= seeds; seed++) {
    // Mirrors sim.mjs seedFor(): seed + index of the check.
    const runId = `${name}-${seed}-oracle`;
    const { plan, expected } = build(name, seed + names.indexOf(name), runId);
    fixtures.push({
      check: name,
      seed,
      runId,
      bodies: plan.map(p => p.body),
      expected,
    });
  }
}
process.stdout.write(JSON.stringify(fixtures));

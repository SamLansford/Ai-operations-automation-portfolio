import { runCase } from './src/regression.mjs';
import { classify } from './src/triage.mjs';

const [revision, ...extra] = process.argv.slice(2);
if (!['baseline', 'faulty'].includes(revision) || extra.length) {
  console.error('Usage: node demo.mjs baseline|faulty');
  process.exitCode = 2;
} else {
  const result = runCase(revision);
  console.log(JSON.stringify({ result, triage: classify(result) }, null, 2));
  if (result.outcome === 'FAIL') process.exitCode = 1;
}

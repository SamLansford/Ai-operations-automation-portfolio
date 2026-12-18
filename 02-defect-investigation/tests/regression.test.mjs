import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runCase, importCustomers } from '../src/regression.mjs';
import { classify } from '../src/triage.mjs';

test('baseline warns and keeps a single record', () => {
  const result = runCase('baseline');
  assert.equal(result.outcome, 'PASS');
  assert.deepEqual(result.evidence.actual, { records: 1, warnings: 1 });
  assert.equal(classify(result).decision, 'PASS');
});
test('seeded failure creates only a sanitized draft', () => {
  const result = runCase('faulty');
  assert.equal(result.outcome, 'FAIL');
  assert.equal(result.errorCode, 'ASSERTION_FAILED');
  result.evidence.actual.secret = 'PRIVATE_MARKER';
  const draft = classify(result);
  assert.equal(draft.decision, 'DRAFT');
  assert.equal(draft.expected.records, 1);
  assert.equal(draft.actual.records, 2);
  assert.equal(draft.runId, result.runId);
  assert.ok(!JSON.stringify(draft).includes('PRIVATE_MARKER'));
});
test('empty batch, two unique IDs and repeated duplicates', () => {
  const a = { externalId: 'DEMO-000' }, b = { externalId: 'DEMO-999' };
  assert.deepEqual(importCustomers([], 'baseline'), { records: 0, warnings: 0 });
  assert.deepEqual(importCustomers([a,b,a,a], 'baseline'), { records: 2, warnings: 2 });
});
test('expected rejection of invalid or missing IDs', () => {
  for (const row of [null, {}, {externalId: 123}, {externalId: 'DEMO-00'}])
    assert.throws(() => importCustomers([row], 'baseline'), TypeError);
});
for (const [label, patch] of Object.entries({
  skipped: { outcome: 'SKIP' }, infrastructure: { outcome: 'ERROR' },
  negative: { outcome: 'PASS' }, timeout: { errorCode: 'TIMEOUT' },
  historical: { provenance: 'HISTORICAL_IMPORT' }, missingRun: { runId: '' },
  missingCase: { caseId: undefined }, malformed: { evidence: null },
  inconsistent: { evidence: runCase('baseline').evidence },
  foreign: { environment: 'CI' }, unknown: { revision: 'other' }
})) test('suppress ' + label, () => {
  assert.deepEqual(classify({ ...runCase('faulty'), ...patch }), { decision: 'IGNORE' });
});
for (const [mode, status] of [['baseline',0], ['faulty',1], ['unknown',2]])
  test('command exit for ' + mode, () => {
    const cli = fileURLToPath(new URL('../demo.mjs', import.meta.url));
    const child = spawnSync(process.execPath, [cli, mode], { encoding: 'utf8' });
    assert.equal(child.status, status, child.stderr);
    if (status !== 2) assert.equal(JSON.parse(child.stdout).triage.decision, status ? 'DRAFT' : 'PASS');
    else assert.equal(child.stdout, '');
  });

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import rows from '../tests/fixtures/duplicate.json' with { type: 'json' };

export function importCustomers(input, revision) {
  if (!['baseline', 'faulty'].includes(revision)) throw new Error('Unknown fixture');
  const stored = new Set();
  let records = 0, warnings = 0;
  for (const row of input) {
    if (!/^DEMO-[0-9]{3}$/.test(typeof row?.externalId === 'string' ? row.externalId : ''))
      throw new TypeError('Invalid synthetic ID');
    if (stored.has(row.externalId)) {
      warnings++;
      if (revision === 'baseline') continue;
      // Seeded defect: the importer warns but still writes the duplicate.
    }
    stored.add(row.externalId);
    records++;
  }
  return { records, warnings };
}

export function runCase(revision) {
  const expected = { records: 1, warnings: 1 };
  const actual = importCustomers(rows, revision);
  const result = {
    runId: randomUUID(), caseId: 'IMPORT-001', revision,
    environment: 'LOCAL', dependencyMode: 'ISOLATED', provenance: 'CAPTURED',
    name: 'Duplicate external ID creates one record and one warning',
    outcome: 'PASS', errorCode: null, evidence: { expected, actual }
  };
  try {
    assert.deepStrictEqual(actual, expected);
  } catch (error) {
    if (!(error instanceof assert.AssertionError)) throw error;
    result.outcome = 'FAIL';
    result.errorCode = 'ASSERTION_FAILED';
  }
  return result;
}

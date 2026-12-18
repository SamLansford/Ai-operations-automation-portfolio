// Shared with the manual n8n preview. Never pass arbitrary input through to a draft.
export function classify(result) {
  const { runId, caseId, revision, environment, dependencyMode, provenance,
    outcome, errorCode, evidence } = result ?? {};
  const { expected, actual } = evidence ?? {};
  const valid = typeof runId === 'string' &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(runId) &&
    caseId === 'IMPORT-001' && ['baseline','faulty'].includes(revision) &&
    environment === 'LOCAL' && dependencyMode === 'ISOLATED' && provenance === 'CAPTURED' &&
    expected?.records === 1 && expected.warnings === 1 &&
    [0,1,2].includes(actual?.records) && [0,1].includes(actual.warnings);
  if (!valid) return { decision: 'IGNORE' };
  const mismatch = actual.records !== 1 || actual.warnings !== 1;
  if (outcome === 'PASS' && errorCode === null && !mismatch)
    return { decision: 'PASS', caseId, revision, records: actual.records, warnings: actual.warnings };
  if (outcome !== 'FAIL' || errorCode !== 'ASSERTION_FAILED' || !mismatch)
    return { decision: 'IGNORE' };
  return {
    decision: 'DRAFT', caseId, runId, revision, environment,
    title: 'Duplicate customer import violates the one-record rule',
    impact: 'Customer counts or duplicate warnings may be incorrect',
    steps: ['Start with an empty import', 'Submit DEMO-104 twice in one batch', 'Count records and warnings'],
    expected: { records: 1, warnings: 1 },
    actual: { records: actual.records, warnings: actual.warnings }
  };
}

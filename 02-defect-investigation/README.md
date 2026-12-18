# Automated QA and defect investigation

**Milestone 1 · Reproduce a duplicate import and decide whether to draft a defect.**

A customer import should save each external ID once and warn on a duplicate. The seeded bug gives the warning but still counts a second write. This small simulation shows why a tester should verify the stored count as well as the warning. Both counts are in memory.

## Try it in two minutes

Use Node.js 24 from this folder. No installation, account, network, database or model is needed for the commands.

~~~sh
node demo.mjs baseline
node demo.mjs faulty
node --test --test-reporter=spec
~~~

The second command deliberately exits **1**. Run the third command separately. The test suite checks that the faulty case actually failed. An unknown scenario exits 2. Every invocation generates a fresh run ID for the same case, IMPORT-001.

| Check on 2026-12-17 | Expected | Observed |
|---|---|---|
| Baseline | One record and one warning | PASS, exit 0, no draft |
| Faulty | Same requirement | FAIL, two records and one warning, exit 1, DRAFT |
| Node unit, fixture, command and export checks | Detect the seeded failure and suppress non-defects | 20 passed, 0 skipped in the isolated staging run (401 ms rounded) |
| Full manual n8n workflow | One item per branch | Execution 19240 succeeded in 143 ms. Verified PASS and DRAFT fields in the editor. |

The execution duration measures a single local replay. It excludes the Node regression. The failure is intentional and unrelated to the existing support ticket project.

~~~mermaid
flowchart LR
  A[Manual Trigger] --> B[Load Synthetic Case] --> C[Validate Case Result] --> D{Eligible Failure?}
  D -->|Yes| E[Preview Defect Draft]
  D -->|No| F[No Defect]
~~~

### Manual walkthrough

Use the existing unpublished **Portfolio 2 - Regression Triage - DEV** or import [the portable workflow](workflows/regression-dev.json) into a fresh local workflow. Leave it unpublished. Choose **Execute workflow** for a full run. Executing one node only checks that step.

1. **Manual Trigger** starts the preview. **Load Synthetic Case** replays two frozen Node results. Their run IDs stay fixed during replay.
2. **Validate Case Result** checks the case, run ID, source, environment, revision, assertion and evidence. It constructs output from selected fields. **Eligible Failure?** routes only DRAFT to the true branch.
3. Open **Preview Defect Draft** and compare expected records 1 with actual records 2. Open **No Defect** to see the baseline PASS. Ignored items also use this branch. Inspect the decision before counting passes.

The workflow never executes a shell command. To regenerate the portable examples after changing the fixture, run `node build-preview.mjs` locally and rerun the suite. This replaces only the local export and assigns fresh IDs. It does not update the saved n8n workflow.

### Investigate the failure

Start with [the batch](tests/fixtures/duplicate.json). Check whether both IDs are identical. In [the importer](src/regression.mjs), follow the second row. The faulty revision increments warnings and continues to the write counter. The baseline skips that write. A fix must preserve the warning. Repeat the baseline and check both numbers.

**Practice:** Compare the run IDs from two faulty invocations. Why should two failed runs eventually link to the same open issue? The run identifies evidence. The case and failed rule identify the recurring problem. If there is no draft, verify the assertion code and provenance in [the classifier](src/triage.mjs). Historical imports, missing identifiers, skips and infrastructure errors are excluded. An expected validation rejection belongs in a passing negative test.

**Customer update:** We reproduced a duplicate count in a test import. The warning appeared, but the duplicate was still counted. We will verify both the record count and warning before closing the issue.

**Limits:** This is a local draft preview. It uses the existing outcome vocabulary with project-specific evidence. No live website adapter, database writes, assignment, durable IDs, deduplication, automatic retest or external reporting yet. n8n stores its ordinary manual execution history. No database record is expected. The next milestone needs isolated MySQL verification, including concurrent replays and rollback.

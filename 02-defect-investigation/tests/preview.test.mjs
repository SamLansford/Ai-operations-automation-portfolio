import test from 'node:test';
import assert from 'node:assert/strict';
import workflow from '../workflows/regression-dev.json' with {type:'json'};
import {classify} from '../src/triage.mjs';
import {runCase} from '../src/regression.mjs';

test('preview is manual, inactive and credential free', () => {
  assert.equal(workflow.active,false);
  assert.deepEqual(workflow.nodes.map(n=>n.type.split('.').at(-1)),
    ['manualTrigger','code','code','if','noOp','noOp']);
  assert.ok(workflow.nodes.every(n=>!n.credentials));
  assert.deepEqual(workflow.connections['Eligible Failure?'].main.map(x=>x[0].node),
    ['Preview Defect Draft','No Defect']);
});
test('embedded examples and classification match the portable case', () => {
  const [,load,validate] = workflow.nodes;
  const samples = JSON.parse(load.parameters.jsCode.split('const samples = ')[1].split(';')[0]);
  assert.deepEqual(samples.map(s=>classify(s).decision),['PASS','DRAFT']);
  for (const sample of samples)
    assert.deepEqual({...runCase(sample.revision),runId:sample.runId},sample);
  assert.ok(validate.parameters.jsCode.startsWith(classify.toString().replaceAll('\r\n','\n')) ||
    validate.parameters.jsCode.startsWith(classify.toString()));
});

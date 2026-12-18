import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { runCase } from './src/regression.mjs';
import { classify } from './src/triage.mjs';

const samples = ['baseline', 'faulty'].map(runCase);
const names = ['Manual Trigger', 'Load Synthetic Case', 'Validate Case Result', 'Eligible Failure?', 'Preview Defect Draft', 'No Defect'];
const types = ['manualTrigger','code','code','if','noOp','noOp'];
const parameters = [
  {},
  { jsCode: 'const samples = ' + JSON.stringify(samples, null, 2) + ';\nreturn samples.map(json => ({json}));' },
  { jsCode: classify.toString() + '\nreturn $input.all().map(item => ({json:{preview:true,...classify(item.json)}}));' },
  { conditions: {
    options: { caseSensitive:true, leftValue:'', typeValidation:'strict', version:2 },
    conditions: [{id:randomUUID(), leftValue:'={{ $json.decision }}', rightValue:'DRAFT',
      operator:{type:'string', operation:'equals'}}], combinator:'and'
  }, options:{} }, {}, {}
];
const nodes = names.map((name,i) => ({
  id:randomUUID(), name, type:'n8n-nodes-base.' + types[i],
  typeVersion:[1,2,2,2.2,1,1][i], parameters:parameters[i],
  position:[Math.min(i,4)*240, i===4 ? -120 : i===5 ? 120 : 0]
}));
const connections = {};
for (let i=0; i<4; i++) {
  const next = i===3 ? [4,5] : [i+1];
  connections[names[i]] = {main:next.map(j=>[{node:names[j],type:'main',index:0}])};
}
const workflow = {name:'Portfolio 2 - Regression Triage - DEV', active:false,
  nodes, connections, settings:{executionOrder:'v1'}};
writeFileSync(new URL('./workflows/regression-dev.json',import.meta.url), JSON.stringify(workflow,null,2)+'\n');

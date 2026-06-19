import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const runtime = require('./tracking-history-demo-runtime.js');
const fixture = name => readFileSync(new URL(`./test/fixtures/${name}`, import.meta.url), 'utf8');

const markdown = fixture('tracking-history.md');
const sidecar = JSON.parse(fixture('tracking-history.collab.yaml'));
const model = runtime.compileDemo({ markdown, sidecar });

assert.equal(model.document.anchors['src-payment-release'].excerpt, '결제 실패 유형별 사용자 안내 정책을 확정한다.');
assert.equal(model.missions.find(mission => mission.id === 'mission-payment-release')?.goals.length, 2);

const checks = Object.fromEntries(model.document.syntaxChecks.map(check => [check.id, check.status]));
assert.equal(checks.heading, 'supported');
assert.equal(checks.fenced_code, 'supported');
assert.equal(checks.task_list, 'flattened');
assert.equal(checks.table, 'browser_only');

const target = 'publication:publication-payment-pr-142';
const paths = runtime.traceProvenance(model.graph, target);
assert.ok(paths.length >= 3);
assert.ok(paths.some(path => path.nodes.includes('adjustment:adjustment-message-policy')));
assert.ok(paths.every(path => path.nodes.at(-1) === target));

const html = readFileSync(new URL('./tracking-history-demo.html', import.meta.url), 'utf8');
[
  'tracking-history-demo-runtime.js',
  'tracking-history.md',
  'tracking-history.collab.yaml',
  'Docs → Mission → Goal → Workflow → History',
  '작업 이력 추적',
].forEach(asset => assert.ok(html.includes(asset), `HTML must load ${asset}`));

console.log('Tracking history demo fitness passed');

#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { collect } = require('./collect_artifact_governance_baseline.cjs');
const { validate } = require('./check_artifact_governance_baseline.cjs');
const { measure } = require('./measure_artifact_governance_checks.cjs');

const packageRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(packageRoot, '../../../..');
const example = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'examples/artifact-governance-baseline.example.json'),
    'utf8',
  ),
);
const copy = value => JSON.parse(JSON.stringify(value));

assert.equal(validate(copy(example)).valid, true, 'canonical baseline example must pass');

const widenedAuthority = copy(example);
widenedAuthority.authorityEffect = 'phase_acceptance';
assert.equal(validate(widenedAuthority).valid, false, 'baseline cannot grant authority');

const missingGuardrail = copy(example);
missingGuardrail.guardrails.pop();
assert.equal(
  validate(missingGuardrail).valid,
  false,
  'every non-compensatory guardrail must be represented exactly once',
);

const badTokenEstimate = copy(example);
badTokenEstimate.documentation.defaultContext.tokenEstimate += 1;
assert.equal(
  validate(badTokenEstimate).valid,
  false,
  'context byte and token approximation must stay comparable',
);

const silentUnavailable = copy(example);
silentUnavailable.limitations = [];
assert.equal(
  validate(silentUnavailable).valid,
  false,
  'unavailable measurements require an explicit limitation',
);

const falseObservedReconciliation = copy(example);
falseObservedReconciliation.operationReconciliation.status = 'observed';
falseObservedReconciliation.operationReconciliation.worktreeCount = null;
assert.equal(
  validate(falseObservedReconciliation).valid,
  false,
  'observed reconciliation requires complete aggregates and evidence',
);

const live = collect(repoRoot, {
  capturedAt: '2026-08-21T00:00:00.000Z',
  condition: 'cold',
  environmentRef: 'environment:test-repository-snapshot',
});
assert.equal(
  validate(live).valid,
  true,
  'repository collector output must satisfy the baseline contract',
);
assert.ok(
  live.inventory.totalFiles > 500,
  'collector must cover the complete Loop Architecture tree',
);
assert.equal(
  live.documentation.defaultContext.surfaceRefs.length,
  2,
  'collector must preserve the current duplicate default-context baseline',
);
assert.equal(
  live.operationReconciliation.status,
  'unavailable',
  'provider state must remain outside the repository-local collector',
);

const measured = measure(
  live,
  [{ id: 'self-test', command: process.execPath, args: ['-e', 'process.stdout.write("ok")'] }],
  'warm',
  repoRoot,
);
assert.equal(validate(measured).valid, true, 'measured checker evidence must remain schema-valid');
assert.equal(
  measured.checkerObservations.find(item => item.id === 'check:self-test-warm').status,
  'passed',
  'measurement runner must preserve the command outcome',
);

process.stdout.write('artifact-governance baseline tests passed\n');

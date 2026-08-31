#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { checkGateSet, checkLoopBindings, checkRepository } = require('./check_gates.cjs');

const root = process.cwd();

test('current Gate definitions and bindings converge', () => {
  assert.deepEqual(checkRepository().issues, []);
});

test('missing Gate definition fails exact coverage', () => {
  const gateSet = JSON.parse(
    fs.readFileSync(
      path.join(
        root,
        'artifacts/gates/requirement-realization/functional-requirement-realization/gate-set.json',
      ),
      'utf8',
    ),
  );
  gateSet.gateRefs.pop();
  assert.ok(checkGateSet(gateSet).issues.includes('definition_coverage'));
});

test('unknown Loop stage fails exact binding', () => {
  const bindings = JSON.parse(
    fs.readFileSync(
      path.join(
        root,
        'artifacts/agent-loop/meta/loop-architecture-requirement-realization/gate-bindings.json',
      ),
      'utf8',
    ),
  );
  bindings.bindings[0].toStageId = 'missing-stage';
  const loop = { workflow: { stages: [{ id: 'existing-stage' }] } };
  const definitions = new Set(bindings.bindings.map(item => item.gateDefinitionId));
  assert.ok(
    checkLoopBindings(bindings, loop, definitions).some(item =>
      item.startsWith('unknown_to_stage:'),
    ),
  );
});

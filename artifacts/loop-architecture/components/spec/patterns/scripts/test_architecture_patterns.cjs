#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { loadUnits, validateUnits } = require('./check_architecture_patterns.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('current architecture pattern units conform', () => {
  assert.deepEqual(validateUnits(loadUnits()), []);
});

test('runtime state is rejected from reusable patterns', () => {
  const units = clone(loadUnits());
  units[0].record.workerId = 'worker-live';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('forbidden runtime field'),
    ),
  );
});

test('every pattern binds the component that owns its framework capability', () => {
  const units = clone(loadUnits());
  const workflow = units.find(unit => unit.record.domain === 'workflow');
  workflow.record.componentRef =
    'artifacts/loop-architecture/components/execution-routing/component.json';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('workflow pattern must bind owning component'),
    ),
  );
});

test('every pattern is colocated beneath its owning component', () => {
  const units = clone(loadUnits());
  const workflow = units.find(unit => unit.record.domain === 'workflow');
  workflow.ref =
    'artifacts/loop-architecture/components/execution-routing/patterns/pipeline/workflow-pattern.json';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('workflow pattern must be placed under'),
    ),
  );
});

test('workflow pattern cannot bind a package catalog as coordination meaning', () => {
  const units = clone(loadUnits());
  const workflow = units.find(unit => unit.record.domain === 'workflow');
  workflow.record.workflow.coordinationPolicyRef =
    'artifacts/agent-loop/meta/agent-coordination-policy/vocabularies/agent-coordination-pattern-policy.json';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('native descriptor'),
    ),
  );
});

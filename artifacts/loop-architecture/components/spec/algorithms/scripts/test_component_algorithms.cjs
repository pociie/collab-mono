#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { loadUnits, validateUnits } = require('./check_component_algorithms.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('current component-owned Loop Architecture algorithms conform', () => {
  assert.deepEqual(validateUnits(loadUnits()), []);
});

test('live runtime handles are rejected', () => {
  const units = clone(loadUnits());
  units[0].record.runtimeHandle = 'live-handle';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('forbidden runtime field'),
    ),
  );
});

test('package implementations are rejected', () => {
  const units = clone(loadUnits());
  units[0].record.realization.implementationRef =
    'artifacts/loop-architecture/package/legacy/scripts/generate.cjs';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('package refs are prohibited'),
    ),
  );
});

test('algorithm cannot claim a different owning component', () => {
  const units = clone(loadUnits());
  units[0].record.componentRef =
    'artifacts/loop-architecture/components/execution-routing/component.json';
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('componentRef must equal'),
    ),
  );
});

test('research requirements must resolve to evaluation cases', () => {
  const units = clone(loadUnits());
  units[0].record.requirementRefs = ['unknown:requirement'];
  assert.ok(
    validateUnits(units, { skipCatalogScan: true }).some(item =>
      item.includes('requirementRefs must exactly match'),
    ),
  );
});

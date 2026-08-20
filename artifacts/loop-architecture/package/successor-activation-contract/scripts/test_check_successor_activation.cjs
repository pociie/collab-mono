#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_successor_activation.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const baseline = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'examples/successor-activation.example.json'), 'utf8'),
);

function merge(target, patch) {
  if (Array.isArray(patch)) return JSON.parse(JSON.stringify(patch));
  if (!patch || typeof patch !== 'object') return patch;
  const copy = { ...target };
  for (const [key, value] of Object.entries(patch)) {
    copy[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? merge(target?.[key] || {}, value)
        : JSON.parse(JSON.stringify(value));
  }
  return copy;
}

assert.equal(validate(baseline).valid, true, JSON.stringify(validate(baseline).findings));

for (const [fixture, expected] of [
  ['invalid-generic-continue-selection.patch.json', 'SUCCESSOR-SELECTION-001'],
  ['invalid-persona-human-substitution.patch.json', 'SUCCESSOR-PERSONA-002'],
  ['invalid-git-implicit-authorization.patch.json', 'SUCCESSOR-GIT-001'],
]) {
  const patch = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'fixtures', fixture), 'utf8'));
  const result = validate(merge(baseline, patch));
  assert.equal(result.valid, false, `${fixture} unexpectedly passed`);
  assert(
    result.findings.some(item => item.id === expected),
    JSON.stringify(result.findings),
  );
}

const unsafeAnalyst = merge(baseline, {});
unsafeAnalyst.architecture.actorBindings.push({
  agentId: 'unsafe-self-pilot-analyst',
  profileRef: 'profile:unsafe-self-pilot-analyst',
  role: 'analysis_settlement_curator',
  activation: 'active',
  authorityMode: 'advisory',
  effectScopes: ['publication'],
  nonAuthority: ['participant_response'],
});
const unsafeAnalystResult = validate(unsafeAnalyst);
assert.equal(unsafeAnalystResult.valid, false, 'unsafe analysis curator unexpectedly passed');
assert(
  unsafeAnalystResult.findings.some(item => item.id === 'SUCCESSOR-PERSONA-005'),
  JSON.stringify(unsafeAnalystResult.findings),
);

console.log('successor activation checker tests passed');

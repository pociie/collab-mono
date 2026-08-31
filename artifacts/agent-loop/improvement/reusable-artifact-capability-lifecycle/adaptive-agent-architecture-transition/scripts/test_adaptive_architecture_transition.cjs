#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const {
  EXAMPLES,
  PACKAGE,
  canonicalDigest,
  checkRecord,
  loadJson,
} = require('./check_adaptive_architecture_transition.cjs');

function load(name) {
  return loadJson(path.join(PACKAGE, 'examples', name));
}
function resign(value) {
  value.integrity.digest = canonicalDigest(value);
  return value;
}
function ids(value) {
  return checkRecord(resign(value)).map(row => row.id);
}

test('all canonical examples are structurally valid', () => {
  for (const ref of EXAMPLES)
    assert.deepEqual(checkRecord(loadJson(path.join(PACKAGE, ref))), [], ref);
});
test('a transient observation cannot confirm a transitionable bottleneck', () => {
  const value = load('coordinator-bottleneck.example.json');
  value.persistence.persistent = false;
  assert.ok(ids(value).includes('transitionable_without_persistent_quality_evidence'));
});
test('an in-flight task must be classified exactly once', () => {
  const value = load('contract-net-redistribution.example.json');
  value.tasks.push(structuredClone(value.tasks[0]));
  assert.ok(ids(value).includes('duplicate_task_classification'));
});
test('active effects cannot be called movable checkpointed work', () => {
  const value = load('work-stealing-redistribution.example.json');
  value.tasks[0].effectState = 'active_noncompensatable';
  assert.ok(ids(value).includes('unsafe_movable_task'));
});
test('protocol detail must match exactly one protocol type', () => {
  const value = load('contract-net-redistribution.example.json');
  value.protocol.workStealing = {
    dequePolicyRef: 'deque:test',
    victimSelectionPolicyRef: 'victim:test',
    stealSizePolicyRef: 'size:test',
    affinityPolicyRef: 'affinity:test',
    duplicateSuppressionRef: 'dedupe:test',
    attemptReceiptRefs: ['attempt:test'],
  };
  assert.ok(ids(value).includes('protocol_shape_mismatch'));
});
test('target ownership epoch must advance', () => {
  const value = load('central-to-hierarchical-transition.example.json');
  value.ownership.targetEpoch = value.ownership.sourceEpoch;
  assert.ok(ids(value).includes('transition_epoch_not_increasing'));
});
test('target strategy must register the exact source and target kernel pair', () => {
  const value = load('central-to-hierarchical-transition.example.json');
  value.sourceArchitecture.kernelId = 'pipeline';
  assert.ok(ids(value).includes('runtime_kernel_transition_not_registered'));
});
test('pre-activation candidates cannot claim an activation receipt', () => {
  const value = load('central-to-hierarchical-transition.example.json');
  value.activation.activationReceiptRef = 'receipt:impossible';
  assert.ok(ids(value).includes('preactivation_record_has_activation_receipt'));
});
test('comparison allows at most one effectful variant', () => {
  const value = load('adaptive-architecture-shadow-comparison.example.json');
  value.variants[1].effectful = true;
  assert.ok(ids(value).includes('multiple_effectful_variants'));
});
test('comparison measurement must cover the exact variant set', () => {
  const value = load('adaptive-architecture-shadow-comparison.example.json');
  value.measurements[0].variantValues['variant:unbound:fixture'] = 0;
  assert.ok(ids(value).includes('measurement_variant_mismatch'));
});
test('mandatory rubric failure cannot receive a structurally valid disposition', () => {
  const value = load('central-to-hierarchical-transition.example.json');
  value.rubric.results[0].anchor = 'fails_mandatory';
  assert.ok(ids(value).includes('compensatory_rubric_disposition'));
});
test('integrity detects changes when the record is not resigned', () => {
  const value = load('coordinator-bottleneck.example.json');
  value.disposition = 'suspected';
  assert.ok(
    checkRecord(value)
      .map(row => row.id)
      .includes('integrity_digest_mismatch'),
  );
});

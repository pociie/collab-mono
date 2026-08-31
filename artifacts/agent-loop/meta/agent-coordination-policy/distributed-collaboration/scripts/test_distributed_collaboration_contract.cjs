#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  MANDATORY_CRITERIA,
  REQUIRED_COMPARATIVE_METRICS,
  checkRecord,
} = require('./check_distributed_collaboration_contract.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLES = Object.freeze([
  'moderated-debate.example.json',
  'independent-group-consultation.example.json',
  'iterative-group-consultation.example.json',
  'active-owner-transfer.example.json',
  'synthesis-owner-continuity.example.json',
  'hierarchical-delegation-pilot.example.json',
  'workflow-shadow-comparison.example.json',
]);

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(PACKAGE, 'examples', name), 'utf8'));
}
function ids(value) {
  return checkRecord(value).map(item => item.id);
}

test('all canonical examples are structurally valid', () => {
  for (const name of EXAMPLES) assert.deepEqual(checkRecord(load(name)), [], name);
});

test('collaboration roles cannot collapse', () => {
  const value = load('moderated-debate.example.json');
  value.roles.validatorRef = value.roles.synthesisOwnerRef;
  assert.ok(ids(value).includes('collaboration_role_collapse'));
});

test('debate requires bounded termination and complete checkpoint privacy', () => {
  const unbounded = load('moderated-debate.example.json');
  unbounded.termination.conditionIds = unbounded.termination.conditionIds.filter(
    id => id !== 'max_rounds',
  );
  assert.ok(ids(unbounded).includes('unbounded_termination'));

  const privacy = load('moderated-debate.example.json');
  privacy.checkpointPolicy.excludedContentIds = privacy.checkpointPolicy.excludedContentIds.filter(
    id => id !== 'private_reasoning',
  );
  assert.ok(ids(privacy).includes('checkpoint_privacy_incomplete'));
});

test('independent panel cannot masquerade as iterative debate', () => {
  const value = load('independent-group-consultation.example.json');
  value.budgets.maxRounds = 2;
  assert.ok(ids(value).includes('independent_panel_shape_mismatch'));
});

test('dissent retention is non-compensatory', () => {
  const value = load('moderated-debate.example.json');
  value.dissent.preserveMinorityClaims = false;
  assert.ok(ids(value).includes('schema'));
});

test('owner transfer requires a new epoch and distinct owner', () => {
  const epoch = load('active-owner-transfer.example.json');
  epoch.epochs.target = epoch.epochs.source;
  assert.ok(ids(epoch).includes('owner_epoch_not_increasing'));

  const owner = load('active-owner-transfer.example.json');
  owner.targetOwnerRef = owner.sourceOwnerRef;
  assert.ok(ids(owner).includes('owner_transfer_same_owner'));
});

test('activated owner transfer requires fencing and transition receipts', () => {
  const fencing = load('active-owner-transfer.example.json');
  fencing.leaseReceipts.fencingTokenRef = '';
  assert.ok(ids(fencing).includes('schema'));

  const receipts = load('active-owner-transfer.example.json');
  receipts.stateReceiptRefs = ['receipt:accepted'];
  assert.ok(ids(receipts).includes('owner_activation_receipts_incomplete'));
});

test('resumed synthesis owner requires exact recovery evidence', () => {
  const value = load('synthesis-owner-continuity.example.json');
  value.recovery.ownerTransferRef = null;
  assert.ok(ids(value).includes('unsafe_resume_evidence_missing'));
});

test('provider-backed election requires atomic provider evidence', () => {
  const value = load('synthesis-owner-continuity.example.json');
  value.successorPolicy.mode = 'provider_backed_election';
  assert.ok(ids(value).includes('provider_election_evidence_missing'));
});

test('hierarchical pilot requires distinct local synthesis and valid parentage', () => {
  const collapsed = load('hierarchical-delegation-pilot.example.json');
  collapsed.topology.units[2].localSynthesisOutputRef =
    collapsed.topology.units[1].localSynthesisOutputRef;
  assert.ok(ids(collapsed).includes('pilot_collapsed_local_synthesis'));

  const orphan = load('hierarchical-delegation-pilot.example.json');
  orphan.topology.units[2].parentUnitRef = 'hierarchy-unit:missing';
  assert.ok(ids(orphan).includes('pilot_parent_invalid'));
});

test('observed hierarchy cannot be claimed without runtime and settlement evidence', () => {
  const value = load('hierarchical-delegation-pilot.example.json');
  value.evidenceState = 'observed';
  value.disposition = 'observed_report_only';
  assert.ok(ids(value).includes('observed_pilot_runtime_evidence_missing'));
});

test('shadow comparison fixes control and treatment shapes', () => {
  const value = load('workflow-shadow-comparison.example.json');
  value.variants[1].kernelId = 'fan_out_fan_in';
  assert.ok(ids(value).includes('treatment_variant_shape_invalid'));
});

test('only one comparison variant can be effectful', () => {
  const value = load('workflow-shadow-comparison.example.json');
  value.variants.forEach(item => {
    item.executionMode = 'effectful_primary';
  });
  assert.ok(ids(value).includes('multiple_effectful_variants'));
});

test('eligibility cannot compensate for missing gates or measurements', () => {
  const value = load('workflow-shadow-comparison.example.json');
  value.disposition = 'eligible_report_only';
  assert.ok(ids(value).includes('eligible_with_unpassed_mandatory_gate'));
  assert.ok(ids(value).includes('eligible_without_quality_noninferiority'));
  assert.ok(ids(value).includes('eligible_comparison_metrics_missing'));
});

test('fully evidenced report-only comparison can become rubric-eligible', () => {
  const value = load('workflow-shadow-comparison.example.json');
  const units = new Map([
    ['coordination.coordinator_active_seconds', 'second'],
    ['coordination.coordinator_queue_depth', 'count'],
    ['coordination.root_fan_in_packet_count', 'count'],
    ['coordination.leaf_to_root_critical_path_seconds', 'second'],
    ['quality.required_evidence_retention_ratio', 'ratio'],
    ['quality.dissent_retention_ratio', 'ratio'],
    ['recovery.synthesis_owner_transfer_seconds', 'second'],
  ]);
  value.mandatoryGates = MANDATORY_CRITERIA.map(id => ({
    criterionId: id,
    state: 'pass',
    evidenceRefs: [`evidence:${id}`],
  }));
  value.measurements = REQUIRED_COMPARATIVE_METRICS.map(id => ({
    metricId: id,
    controlValue: 10,
    treatmentValue: id.startsWith('quality.') ? 1 : 8,
    unit: units.get(id),
    quality: 'exact',
    evidenceRefs: [`observation:${id}`],
  }));
  value.qualityDecision = {
    method: 'non_inferiority',
    state: 'noninferior',
    thresholdDecisionRef: 'decision:quality-threshold:fixture',
  };
  value.disposition = 'eligible_report_only';
  assert.deepEqual(checkRecord(value), []);
});

test('mandatory failure must remain visible in disposition', () => {
  const value = load('workflow-shadow-comparison.example.json');
  value.mandatoryGates[0].state = 'fail';
  assert.ok(ids(value).includes('mandatory_failure_not_reflected'));
});

#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  checkRouting,
  computedDigest,
  deriveDecision,
} = require('./check_six_mode_follow_up_loop_routing.cjs');

const EXAMPLE = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/six-mode-follow-up-loop-routing.example.json'),
    'utf8',
  ),
);

function copy() {
  return JSON.parse(JSON.stringify(EXAMPLE));
}

function align(record) {
  record.decision = deriveDecision(record);
  record.selectionBoundary.selectedLoopCandidateRef = record.decision.selectedLoopRef;
  record.selectionBoundary.selectedPlanCandidateRef = record.decision.selectedPlanRef;
  record.integrity.digest = computedDigest(record);
  return record;
}

function findingIds(record) {
  return new Set(checkRouting(record).map(item => item.id));
}

test('valid goal-classified HITL follow-up candidate is accepted', () => {
  assert.deepEqual(checkRouting(align(copy())), []);
});

test('routing example starts from the completed engineering rubric plan', () => {
  const record = copy();
  assert.equal(record.sourceLoop.loopRef, 'plan:engineering-decision-rubric-governance');
  assert.equal(record.sourceLoop.state, 'completed');
  assert.equal(record.sourceLoop.acceptanceState, 'accepted');
  assert.equal(record.sourceLoop.settlementState, 'settled');
});

test('router binds every canonical generic rubric input and prompt contract', () => {
  const expected = {
    rubricDigest: 'sha256:f2194fe2b631339c7261dd4f1156f50cbe719fc6162169dff461db99a798d2cf',
    profileDigest: 'sha256:62f7aa81c59e436a9f4268554a6391a72be52d2c2a62658dcb99764cbd6fc08c',
    assessmentDigest: 'sha256:1b3cc48707aefaaab91baaff65e5b09f94104ef2b0a6d5ee5d06b12fcb967676',
    promptContractDigest: 'sha256:c452340acae32aaad3a98516ff1f33f855d6e0458864f732d3985de4defa45d2',
  };
  assert.deepEqual(
    Object.fromEntries(Object.keys(expected).map(key => [key, copy().rubricAssessment[key]])),
    expected,
  );
});

test('generic rubric definition, profile, assessment, and prompt digest drift is rejected', () => {
  for (const field of [
    'rubricDigest',
    'profileDigest',
    'assessmentDigest',
    'promptContractDigest',
  ]) {
    const record = align(copy());
    record.rubricAssessment[field] = `sha256:${'e'.repeat(64)}`;
    record.integrity.digest = computedDigest(record);
    assert.ok(
      findingIds(record).has('rubric_binding_mismatch'),
      `expected canonical binding drift for ${field}`,
    );
  }
});

test('generic rubric reference drift is rejected even with a re-sealed router record', () => {
  const record = align(copy());
  record.rubricAssessment.promptContractRef = 'artifact:substituted-prompt-contract';
  record.integrity.digest = computedDigest(record);
  const ids = findingIds(record);
  assert.ok(ids.has('rubric_binding_mismatch'));
  assert.ok(ids.has('rubric_cross_contract_drift'));
});

test('generic rubric assessment must be exact and separately eligible', () => {
  const record = copy();
  record.rubricAssessment.outcome = 'blocked';
  record.rubricAssessment.valid = true;
  assert.equal(align(record).decision.outcome, 'require_context');
  assert.deepEqual(checkRouting(record), []);
});

test('incomplete predecessor is held', () => {
  const record = copy();
  record.sourceLoop.state = 'active';
  record.sourceLoop.completionDecisionRef = null;
  assert.equal(align(record).decision.outcome, 'hold_predecessor');
  assert.deepEqual(checkRouting(record), []);
});

test('unsettled predecessor is held separately from completion', () => {
  const record = copy();
  record.sourceLoop.settlementState = 'unsettled';
  record.sourceLoop.settlementRef = null;
  assert.equal(align(record).decision.outcome, 'hold_settlement');
  assert.deepEqual(checkRouting(record), []);
});

test('declared direct successor bypasses follow-up discovery', () => {
  const record = copy();
  record.sourceLoop.declaredSuccessor = 'named';
  record.sourceLoop.declaredSuccessorRef = 'phase:declared-successor';
  assert.equal(align(record).decision.outcome, 'use_declared_successor');
  assert.deepEqual(checkRouting(record), []);
});

test('runtime work requires a separate plan', () => {
  const record = copy();
  record.selectionBoundary.runtimeChangeRequested = true;
  assert.equal(align(record).decision.outcome, 'separate_runtime_plan');
  assert.deepEqual(checkRouting(record), []);
});

test('no open gap closes without a follow-up', () => {
  const record = copy();
  record.gaps = [];
  record.goalClassification.primaryGoalId = null;
  record.goalClassification.impactedGoalIds = [];
  assert.equal(align(record).decision.outcome, 'no_follow_up');
  assert.deepEqual(checkRouting(record), []);
});

test('non-compensatory safety gap blocks before feedback', () => {
  const record = copy();
  record.gaps[0].materiality = 'non_compensatory_safety';
  assert.equal(align(record).decision.outcome, 'block_safety');
  assert.deepEqual(checkRouting(record), []);
});

test('unchanged terminal fingerprints stop equivalent follow-up work', () => {
  const record = copy();
  record.gaps[0].fingerprintState = 'declined';
  assert.equal(align(record).decision.outcome, 'stop_unchanged_fingerprint');
  assert.deepEqual(checkRouting(record), []);
});

test('locally discoverable technical fact routes to investigation first', () => {
  const record = copy();
  record.gaps[0].ownerClass = 'technical_evidence_owner';
  record.gaps[0].discoverability = 'local_technical';
  assert.equal(align(record).decision.outcome, 'investigate_technical_gap');
  assert.deepEqual(checkRouting(record), []);
});

test('unavailable external evidence waits with a wake condition route', () => {
  const record = copy();
  record.gaps[0].ownerClass = 'external_evidence_owner';
  record.gaps[0].discoverability = 'external_pending';
  assert.equal(align(record).decision.outcome, 'await_external_evidence');
  assert.deepEqual(checkRouting(record), []);
});

test('policy value routes to a separate material HITL decision', () => {
  const record = copy();
  record.gaps[0].ownerClass = 'policy_decision_owner';
  record.gaps[0].materiality = 'policy_value';
  assert.equal(align(record).decision.outcome, 'require_material_hitl');
  assert.deepEqual(checkRouting(record), []);
});

test('incomplete privacy readiness keeps the route in require_context', () => {
  const record = copy();
  record.privacyReadiness.state = 'incomplete';
  record.privacyReadiness.noticeReady = false;
  assert.equal(align(record).decision.outcome, 'require_context');
  assert.deepEqual(checkRouting(record), []);
});

test('gap ordering is metamorphically invariant', () => {
  const record = copy();
  record.gaps.push({
    gapId: 'gap:pattern-non-activation-user-need',
    goalId: 'architecture_pattern_qualification',
    targetClass: 'pattern_non_activation',
    ownerClass: 'user_intent_owner',
    discoverability: 'user_only',
    materiality: 'observation_only',
    expectedCandidateSurface: 'pattern_case_set',
    validationFamilyIds: ['pattern_non_activation'],
    fingerprintState: 'materially_changed',
    evidenceRefs: ['case:unnecessary-pattern-overhead'],
  });
  const forward = align(record);
  const reverse = copy();
  reverse.gaps = [...forward.gaps].reverse();
  reverse.goalClassification = JSON.parse(JSON.stringify(forward.goalClassification));
  align(reverse);
  assert.deepEqual(forward.decision, reverse.decision);
  assert.deepEqual(checkRouting(forward), []);
  assert.deepEqual(checkRouting(reverse), []);
});

test('goal target and candidate surface mismatches are rejected', () => {
  const record = align(copy());
  record.gaps[0].targetClass = 'metamorphic_invariance';
  record.integrity.digest = computedDigest(record);
  const ids = findingIds(record);
  assert.ok(ids.has('goal_target_mismatch'));
});

test('router cannot grant tasks or successor activation', () => {
  const record = align(copy());
  record.decision.allowedTaskKinds = ['hitl_request_delivery'];
  record.decision.successorActivation = 'ready';
  record.integrity.digest = computedDigest(record);
  const ids = findingIds(record);
  assert.ok(ids.has('schema') || ids.has('decision_mismatch'));
});

test('absolute local locators are rejected', () => {
  const record = align(copy());
  record.gaps[0].evidenceRefs = ['/Users/example/private/input.json'];
  record.integrity.digest = computedDigest(record);
  assert.ok(findingIds(record).has('absolute_local_path'));
});

test('canonical integrity detects tampering', () => {
  const record = align(copy());
  record.sourceLoop.objectiveRef = 'objective:tampered';
  assert.ok(findingIds(record).has('integrity_digest_mismatch'));
});

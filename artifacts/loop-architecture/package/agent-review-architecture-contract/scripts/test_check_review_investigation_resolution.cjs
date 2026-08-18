'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { checkResolution, computedDigest } = require('./check_review_investigation_resolution.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/review-investigation-resolution.example.json');
const REVISION_3_PACKET = path.resolve(
  __dirname,
  '../../../../../.collab/artifacts/loop-operation-modeling-framework-qualification/phase-10/revision-3-review-investigation-resolution.json',
);
const REVISION_4_PACKET = path.resolve(
  __dirname,
  '../../../../../.collab/artifacts/loop-operation-modeling-framework-qualification/phase-10/revision-4-review-investigation-resolution.json',
);

function loadExample() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return checkResolution(record).map(finding => finding.id);
}

test('valid investigation and resolution packet is accepted', () => {
  assert.deepEqual(checkResolution(loadExample()), []);
});

test('packet binds an exact candidate identity', () => {
  const record = clone(loadExample());
  delete record.subject.candidateIdentity.tree;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('correction fingerprint equals the exact subject fingerprint', () => {
  const record = clone(loadExample());
  record.correction.currentFingerprint = `sha256:${'a'.repeat(64)}`;
  redigest(record);
  assert.ok(ids(record).includes('correction_subject_fingerprint_mismatch'));
});

test('actionable finding requires reproducible evidence', () => {
  const record = clone(loadExample());
  delete record.findings[0].reproduction;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('recommendation must identify one declared solution', () => {
  const record = clone(loadExample());
  record.findings[0].recommendedOptionId = 'option:not-declared';
  redigest(record);
  assert.ok(ids(record).includes('recommended_solution_unknown'));
});

test('actionable finding requires at least two feasible solutions', () => {
  const record = clone(loadExample());
  record.findings[0].solutionOptions = [record.findings[0].solutionOptions[0]];
  redigest(record);
  assert.ok(ids(record).includes('solution_alternatives_missing'));
});

test('recommended correction returns to the candidate owner', () => {
  const record = clone(loadExample());
  record.findings[0].solutionOptions[0].ownerRef = 'owner:someone-else';
  redigest(record);
  assert.ok(ids(record).includes('recommended_solution_owner_mismatch'));
});

test('reviewer cannot also own correction, acceptance, or revalidation', () => {
  const base = loadExample();
  for (const field of ['correctionOwnerRef', 'acceptanceOwnerRef', 'revalidatorOwnerRef']) {
    const record = clone(base);
    record.roles[field] = record.roles.reviewerOwnerRef;
    if (field === 'correctionOwnerRef') {
      for (const option of record.findings[0].solutionOptions) {
        option.ownerRef = record.roles.reviewerOwnerRef;
      }
    }
    redigest(record);
    assert.ok(ids(record).includes('reviewer_role_conflict'));
  }
});

test('revalidator cannot be the candidate writer', () => {
  const record = clone(loadExample());
  record.roles.revalidatorOwnerRef = record.roles.candidateOwnerRef;
  redigest(record);
  assert.ok(ids(record).includes('revalidator_writer_conflict'));
});

test('protected writer, decision, revalidation, acceptance, and integration owners do not alias', () => {
  const mutations = [
    record => {
      record.roles.acceptanceOwnerRef = record.roles.candidateOwnerRef;
    },
    record => {
      record.roles.integrationOwnerRef = record.roles.acceptanceOwnerRef;
    },
    record => {
      record.roles.solutionDecisionOwnerRef = record.roles.candidateOwnerRef;
    },
    record => {
      record.roles.revalidatorOwnerRef = record.roles.solutionDecisionOwnerRef;
    },
  ];
  for (const mutate of mutations) {
    const record = clone(loadExample());
    mutate(record);
    redigest(record);
    assert.ok(ids(record).includes('protected_role_conflict'));
  }
});

test('independent revalidation names its separation evidence', () => {
  const record = clone(loadExample());
  record.revalidation.independentFromRefs = [record.roles.reviewerOwnerRef];
  redigest(record);
  assert.ok(ids(record).includes('revalidation_independence_missing'));
});

test('reviewer cannot apply a proposed solution', () => {
  const record = clone(loadExample());
  record.findings[0].solutionOptions[0].reviewerMayApply = true;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('solution application cannot be automatic', () => {
  const record = clone(loadExample());
  record.findings[0].solutionOptions[0].automaticApplication = true;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('worker_done state requires its own completion receipt', () => {
  const record = clone(loadExample());
  record.reviewLifecycle.runtimeCompletionState = 'worker_done_received';
  record.reviewLifecycle.lifecycleLimitationRefs = [];
  redigest(record);
  assert.ok(ids(record).includes('worker_done_receipt_missing'));
});

test('stopped review preserves lifecycle limitation', () => {
  const record = clone(loadExample());
  record.reviewLifecycle.lifecycleLimitationRefs = [];
  redigest(record);
  assert.ok(ids(record).includes('stopped_review_limitation_missing'));
});

test('settlement is separate evidence', () => {
  const record = clone(loadExample());
  record.reviewLifecycle.settlementEvidenceRefs = [];
  redigest(record);
  assert.ok(ids(record).includes('settlement_evidence_missing'));
});

test('justified retention requires owner, reason, wake condition, and evidence', () => {
  const record = clone(loadExample());
  record.reviewLifecycle.resourceSettlementState = 'justified_retention';
  record.reviewLifecycle.settlementEvidenceRefs = [];
  redigest(record);
  const findingIds = ids(record);
  assert.ok(findingIds.includes('justified_retention_control_missing'));
  assert.ok(findingIds.includes('justified_retention_evidence_missing'));
});

test('fully evidenced justified retention is accepted', () => {
  const record = clone(loadExample());
  record.reviewLifecycle.resourceSettlementState = 'justified_retention';
  record.reviewLifecycle.retentionOwnerRef = 'owner:review-resource-retention';
  record.reviewLifecycle.retentionReasonRef = 'reason:bounded-debugging-window';
  record.reviewLifecycle.retentionWakeConditionRef = 'wake:debugging-window-expired';
  redigest(record);
  assert.deepEqual(checkResolution(record), []);
});

test('repeated rejected fingerprint stops equivalent correction', () => {
  const record = clone(loadExample());
  record.correction.priorRejectedFingerprints = [record.correction.currentFingerprint];
  redigest(record);
  assert.ok(ids(record).includes('repeated_fingerprint_must_stop'));
});

test('status and next action agree', () => {
  const record = clone(loadExample());
  record.correction.nextAction = 'independent_revalidation';
  redigest(record);
  assert.ok(ids(record).includes('status_next_action_mismatch'));
});

test('review observation and closed status use their complete action matrix', () => {
  const observation = clone(loadExample());
  observation.status = 'review_observation';
  observation.correction.nextAction = 'independent_revalidation';
  redigest(observation);
  assert.ok(ids(observation).includes('status_next_action_mismatch'));

  const closed = clone(loadExample());
  closed.status = 'closed';
  closed.correction.nextAction = 'owner_decision_required';
  redigest(closed);
  assert.ok(ids(closed).includes('status_next_action_mismatch'));
});

test('same fingerprint limit counts rejected occurrences including the current packet', () => {
  const record = clone(loadExample());
  record.correction.sameFingerprintLimit = 1;
  record.correction.priorRejectedFingerprints = [];
  redigest(record);
  assert.ok(ids(record).includes('repeated_fingerprint_must_stop'));
});

test('unknown root cause preserves unresolved evidence', () => {
  const record = clone(loadExample());
  record.findings[0].rootCause.confidence = 'unknown';
  record.findings[0].rootCause.unknownRefs = [];
  redigest(record);
  assert.ok(ids(record).includes('unknown_root_cause_without_unknowns'));
});

test('review output cannot imply acceptance, transition, or settlement', () => {
  for (const field of [
    'candidateAcceptanceImplied',
    'phaseTransitionImplied',
    'settlementImplied',
  ]) {
    const record = clone(loadExample());
    record.decisionBoundary[field] = true;
    redigest(record);
    assert.ok(ids(record).includes('schema'));
  }
});

test('integrity digest covers the canonical packet', () => {
  const record = clone(loadExample());
  record.integrity.digest = `sha256:${'0'.repeat(64)}`;
  assert.ok(ids(record).includes('integrity_digest_mismatch'));
});

test('strengthened v1 remains compatible with immutable revision 3 and 4 packets', () => {
  for (const packetPath of [REVISION_3_PACKET, REVISION_4_PACKET]) {
    const packet = JSON.parse(fs.readFileSync(packetPath, 'utf8'));
    assert.deepEqual(checkResolution(packet), [], packetPath);
  }
});

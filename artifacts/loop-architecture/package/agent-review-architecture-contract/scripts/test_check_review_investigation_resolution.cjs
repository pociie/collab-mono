'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { checkResolution, computedDigest } = require('./check_review_investigation_resolution.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/review-investigation-resolution.example.json');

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

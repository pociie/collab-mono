#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_independent_review_input.cjs');

const base = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/engineering-independent-review-input.example.json'),
    'utf8',
  ),
);
const copy = () => JSON.parse(JSON.stringify(base));

assert.equal(validate(copy()).valid, true, 'canonical pre-phase advisory snapshot must pass');

function promoteToExact(record) {
  record.status = 'exact_snapshot_recorded';
  record.phaseAdmission.status = 'admitted';
  record.phaseAdmission.predecessorAcceptanceRef = 'acceptance:phase-40';
  record.phaseAdmission.predecessorAcceptanceDigest = `sha256:${'a'.repeat(64)}`;
  record.phaseAdmission.phaseTransitionRef = 'transition:phase-40-to-50';
  record.phaseAdmission.phaseTransitionDigest = `sha256:${'b'.repeat(64)}`;
  record.phaseAdmission.phaseResourceSettlementRef = 'settlement:phase-40-resources';
  record.phaseAdmission.phaseResourceSettlementDigest = `sha256:${'c'.repeat(64)}`;
  record.phaseAdmission.limitationRefs = [];
  record.settlement.decision = 'freeze_ready';
  record.settlement.writerState = 'writer_settled';
  record.settlement.candidateMutationAuthorityReleased = true;
  record.settlement.activeCandidateWriterCount = 0;
  record.reviewSuccessor.status = 'not_started';
  record.dispositions.reportOnlySourceCandidate = 'pending_independent_review';
  return record;
}

assert.equal(
  validate(promoteToExact(copy())).valid,
  true,
  'fully admitted exact snapshot must pass',
);

const fakeReady = copy();
fakeReady.status = 'exact_snapshot_recorded';
assert.equal(
  validate(fakeReady).valid,
  false,
  'exact status cannot invent missing phase admission',
);

const activeWriterFreeze = promoteToExact(copy());
activeWriterFreeze.settlement.writerState = 'writer_active';
activeWriterFreeze.settlement.candidateMutationAuthorityReleased = false;
activeWriterFreeze.settlement.activeCandidateWriterCount = 1;
assert.equal(validate(activeWriterFreeze).valid, false, 'active writer prevents exact freeze');

const wrongPathPartition = copy();
wrongPathPartition.candidate.otherPathCount -= 1;
assert.equal(validate(wrongPathPartition).valid, false, 'path counts must partition the candidate');

const duplicateCheck = copy();
duplicateCheck.validation.checks[1].id = duplicateCheck.validation.checks[0].id;
assert.equal(validate(duplicateCheck).valid, false, 'validation identities must be unique');

const missingCategory = copy();
missingCategory.validation.checks = missingCategory.validation.checks.filter(
  check => check.category !== 'privacy',
);
assert.equal(validate(missingCategory).valid, false, 'privacy validation cannot be omitted');

const passWithoutResult = copy();
passWithoutResult.validation.checks[0].resultRef = null;
assert.equal(validate(passWithoutResult).valid, false, 'pass requires an exact result reference');

const passWithoutExecutionReceipt = copy();
passWithoutExecutionReceipt.validation.checks[0].outputDigest = null;
assert.equal(
  validate(passWithoutExecutionReceipt).valid,
  false,
  'pass requires command, environment, exit and output evidence',
);

const failedCheck = copy();
failedCheck.validation.checks[0].status = 'fail';
assert.equal(
  validate(failedCheck).valid,
  false,
  'failed validation cannot be frozen as review-ready',
);

const unavailableWithoutLimitation = copy();
unavailableWithoutLimitation.validation.checks.at(-1).limitationRefs = [];
assert.equal(
  validate(unavailableWithoutLimitation).valid,
  false,
  'unavailable environment evidence requires a limitation',
);

const unavailableWithInventedResult = copy();
unavailableWithInventedResult.validation.checks.at(-1).resultRef =
  'result:invented-typescript-pass';
unavailableWithInventedResult.validation.checks.at(-1).resultDigest = `sha256:${'f'.repeat(64)}`;
assert.equal(
  validate(unavailableWithInventedResult).valid,
  false,
  'unavailable evidence cannot carry an invented result',
);

const mandatoryUnavailable = copy();
mandatoryUnavailable.validation.checks[0].status = 'unavailable';
mandatoryUnavailable.validation.checks[0].resultRef = null;
mandatoryUnavailable.validation.checks[0].limitationRefs = ['limitation:no-contract-suite'];
assert.equal(
  validate(mandatoryUnavailable).valid,
  false,
  'required freeze validation cannot be unavailable',
);

const startedReview = copy();
startedReview.reviewSuccessor.status = 'accepted';
assert.equal(validate(startedReview).valid, false, 'freeze input cannot claim a review verdict');

const runtimeAdoption = copy();
runtimeAdoption.dispositions.runtimeAdapterAdoption = 'accepted';
assert.equal(validate(runtimeAdoption).valid, false, 'freeze input cannot adopt runtime behavior');

const externalEffect = copy();
externalEffect.settlement.externalEffects = 'known';
assert.equal(validate(externalEffect).valid, false, 'review input requires no external effect');

const missingRepresentativePlan = copy();
delete missingRepresentativePlan.criteriaAndPolicy.representativeCalibrationPlanDigest;
assert.equal(
  validate(missingRepresentativePlan).valid,
  false,
  'exact review input requires its representative calibration plan digest',
);

const runRefWithoutDigest = copy();
delete runRefWithoutDigest.criteriaAndPolicy.representativeCalibrationRunDigest;
assert.equal(
  validate(runRefWithoutDigest).valid,
  false,
  'representative run reference without digest must fail',
);

const runDigestWithoutRef = copy();
delete runDigestWithoutRef.criteriaAndPolicy.representativeCalibrationRunRef;
assert.equal(
  validate(runDigestWithoutRef).valid,
  false,
  'representative run digest without reference must fail',
);

process.stdout.write('engineering-independent-review-input contract tests: 20 passed\n');

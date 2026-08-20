#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { sha256, validateBundle } = require('./check_engineering_calibration_bundle.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const exampleRoot = path.resolve(__dirname, '../examples');
const planPath = path.join(exampleRoot, 'engineering-representative-calibration-plan.example.json');
const readinessPath = path.join(exampleRoot, 'engineering-calibration-readiness.example.json');
const reviewPath = path.join(exampleRoot, 'engineering-independent-review-input.example.json');
const runPath = path.join(exampleRoot, 'engineering-representative-calibration-run.example.json');
const parse = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const serialize = record => Buffer.from(`${JSON.stringify(record, null, 2)}\n`);
const artifact = (artifactPath, record) => ({
  path: artifactPath,
  record,
  content: serialize(record),
});
const copy = value => JSON.parse(JSON.stringify(value));

const plan = parse(planPath);
const readiness = parse(readinessPath);
readiness.representativeCalibrationPlan.planDigest = sha256(serialize(plan));
const review = parse(reviewPath);
review.candidate.candidateRef = readiness.candidate.trackedCandidateRef;
review.candidate.baseCommit = readiness.candidate.baseCommit;
review.criteriaAndPolicy.calibrationManifestRef = path.relative(repoRoot, readinessPath);
review.criteriaAndPolicy.calibrationManifestDigest = sha256(serialize(readiness));
review.criteriaAndPolicy.representativeCalibrationPlanRef = path.relative(repoRoot, planPath);
review.criteriaAndPolicy.representativeCalibrationPlanDigest = sha256(serialize(plan));
const run = parse(runPath);
run.planBinding.planDigest = sha256(serialize(plan));
review.criteriaAndPolicy.representativeCalibrationRunRef = path.relative(repoRoot, runPath);
review.criteriaAndPolicy.representativeCalibrationRunDigest = sha256(serialize(run));

function bundle(nextReadiness = readiness, nextPlan = plan, nextReview = null, nextRun = null) {
  return {
    repoRoot,
    readiness: artifact(readinessPath, nextReadiness),
    representativePlan: artifact(planPath, nextPlan),
    ...(nextRun ? { representativeRun: artifact(runPath, nextRun) } : {}),
    ...(nextReview ? { reviewInput: artifact(reviewPath, nextReview) } : {}),
  };
}

assert.equal(validateBundle(bundle()).valid, true, 'canonical readiness and plan bundle must pass');
assert.equal(
  validateBundle(bundle(readiness, plan, review)).valid,
  true,
  'canonical external review input must close over the exact readiness and plan bytes',
);
assert.equal(
  validateBundle(bundle(readiness, plan, null, run)).valid,
  true,
  'canonical representative run must close over the exact plan bytes',
);
assert.equal(
  validateBundle(bundle(readiness, plan, review, run)).valid,
  true,
  'canonical review input must close over the exact representative run bytes',
);

const wrongPlanRef = copy(readiness);
wrongPlanRef.representativeCalibrationPlan.planRef = 'detached/representative-plan.json';
wrongPlanRef.representativeCalibrationPlan.scenarioCatalogRef =
  'detached/representative-plan.json#scenarios';
assert.equal(
  validateBundle(bundle(wrongPlanRef)).valid,
  false,
  'detached plan reference must fail',
);

const wrongPlanDigest = copy(readiness);
wrongPlanDigest.representativeCalibrationPlan.planDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(validateBundle(bundle(wrongPlanDigest)).valid, false, 'stale plan bytes must fail');

const wrongScope = copy(readiness);
wrongScope.representativeCalibrationPlan.candidateScopeRef = 'candidate-scope:detached';
assert.equal(validateBundle(bundle(wrongScope)).valid, false, 'candidate scope drift must fail');

const wrongUserProjection = copy(readiness);
wrongUserProjection.representativeCalibrationPlan.engineeringUserProjectionRefs[0] =
  'engineering-user-projection:detached';
assert.equal(
  validateBundle(bundle(wrongUserProjection)).valid,
  false,
  'engineering-user projection drift must fail',
);

const wrongStudyDesign = copy(readiness);
wrongStudyDesign.representativeCalibrationPlan.studyDesignRefs[0] = 'study-design:detached';
assert.equal(
  validateBundle(bundle(wrongStudyDesign)).valid,
  false,
  'single-user study-design drift must fail',
);

const wrongReviewProfile = copy(readiness);
wrongReviewProfile.representativeCalibrationPlan.reviewAgentProfileRefs[0] =
  'artifacts/agents/detached-reviewer.yaml';
assert.equal(
  validateBundle(bundle(wrongReviewProfile)).valid,
  false,
  'reusable review-profile drift must fail',
);

const wrongDataDisposition = copy(readiness);
wrongDataDisposition.representativeCalibrationPlan.dataDispositionRefs[0] =
  'data-disposition:detached';
assert.equal(
  validateBundle(bundle(wrongDataDisposition)).valid,
  false,
  'data-disposition drift must fail',
);

const wrongDataItem = copy(readiness);
wrongDataItem.representativeCalibrationPlan.dataItemDefinitionRefs[0] = 'cohort-data-item:detached';
assert.equal(
  validateBundle(bundle(wrongDataItem)).valid,
  false,
  'cohort data-item drift must fail',
);

const wrongCohort = copy(readiness);
wrongCohort.calibrationPlanes[4].cohortDefinitionRef =
  wrongCohort.calibrationPlanes[5].cohortDefinitionRef;
assert.equal(validateBundle(bundle(wrongCohort)).valid, false, 'cohort binding drift must fail');

const wrongScenario = copy(readiness);
wrongScenario.calibrationPlanes[0].scenarioRefs[0] = 'scenario:detached-leaf';
assert.equal(validateBundle(bundle(wrongScenario)).valid, false, 'leaf scenario drift must fail');

const wrongMeasureContract = copy(readiness);
wrongMeasureContract.operationalMeasures[0].measurementContractRef =
  wrongMeasureContract.representativeCalibrationPlan.measurementContractRefs[0];
assert.equal(
  validateBundle(bundle(wrongMeasureContract)).valid,
  false,
  'measure-to-contract drift must fail',
);

const wrongMeasureOwner = copy(readiness);
wrongMeasureOwner.operationalMeasures[0].ownerRef = 'owner:detached';
assert.equal(
  validateBundle(bundle(wrongMeasureOwner)).valid,
  false,
  'measure owner drift must fail',
);

const wrongMeasureUnit = copy(readiness);
wrongMeasureUnit.operationalMeasures[0].unit = 'ratio';
assert.equal(validateBundle(bundle(wrongMeasureUnit)).valid, false, 'measure unit drift must fail');

const wrongReadinessReviewRef = copy(review);
wrongReadinessReviewRef.criteriaAndPolicy.calibrationManifestRef = 'detached/readiness.json';
assert.equal(
  validateBundle(bundle(readiness, plan, wrongReadinessReviewRef)).valid,
  false,
  'review readiness reference drift must fail',
);

const wrongReadinessReviewDigest = copy(review);
wrongReadinessReviewDigest.criteriaAndPolicy.calibrationManifestDigest = `sha256:${'1'.repeat(64)}`;
assert.equal(
  validateBundle(bundle(readiness, plan, wrongReadinessReviewDigest)).valid,
  false,
  'review readiness digest drift must fail',
);

const wrongPlanReviewDigest = copy(review);
wrongPlanReviewDigest.criteriaAndPolicy.representativeCalibrationPlanDigest = `sha256:${'2'.repeat(64)}`;
assert.equal(
  validateBundle(bundle(readiness, plan, wrongPlanReviewDigest)).valid,
  false,
  'review plan digest drift must fail',
);

const wrongReviewCandidate = copy(review);
wrongReviewCandidate.candidate.candidateRef = 'candidate:detached';
assert.equal(
  validateBundle(bundle(readiness, plan, wrongReviewCandidate)).valid,
  false,
  'review candidate drift must fail',
);

const wrongReviewBase = copy(review);
wrongReviewBase.candidate.baseCommit = 'f'.repeat(40);
assert.equal(
  validateBundle(bundle(readiness, plan, wrongReviewBase)).valid,
  false,
  'review base drift must fail',
);

const invalidPlan = copy(plan);
delete invalidPlan.scenarios[0].scenarioRefs;
assert.equal(
  validateBundle(bundle(readiness, invalidPlan)).valid,
  false,
  'an individually invalid artifact must fail bundle closure',
);

const wrongRunPlanRef = copy(run);
wrongRunPlanRef.planBinding.planRef = 'detached/representative-plan.json';
assert.equal(
  validateBundle(bundle(readiness, plan, null, wrongRunPlanRef)).valid,
  false,
  'representative run plan reference drift must fail',
);

const wrongRunPlanDigest = copy(run);
wrongRunPlanDigest.planBinding.planDigest = `sha256:${'3'.repeat(64)}`;
assert.equal(
  validateBundle(bundle(readiness, plan, null, wrongRunPlanDigest)).valid,
  false,
  'representative run plan digest drift must fail',
);

const wrongRunCohort = copy(run);
wrongRunCohort.cohortRuns[0].cohortRef = 'cohort-definition:detached';
assert.equal(
  validateBundle(bundle(readiness, plan, null, wrongRunCohort)).valid,
  false,
  'representative run cohort drift must fail',
);

const falseRunObservation = copy(run);
falseRunObservation.measureResults[0].status = 'observed';
assert.equal(
  validateBundle(bundle(readiness, plan, null, falseRunObservation)).valid,
  false,
  'representative run false observation must fail',
);

const wrongReviewRunDigest = copy(review);
wrongReviewRunDigest.criteriaAndPolicy.representativeCalibrationRunDigest = `sha256:${'4'.repeat(64)}`;
assert.equal(
  validateBundle(bundle(readiness, plan, wrongReviewRunDigest, run)).valid,
  false,
  'review-input representative-run digest drift must fail',
);

process.stdout.write('engineering-calibration-bundle contract tests: 28 passed\n');

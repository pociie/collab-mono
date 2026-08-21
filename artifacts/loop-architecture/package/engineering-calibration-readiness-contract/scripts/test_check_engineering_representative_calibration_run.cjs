#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_representative_calibration_run.cjs');

const exampleRoot = path.resolve(__dirname, '../examples');
const planContent = fs.readFileSync(
  path.join(exampleRoot, 'engineering-representative-calibration-plan.example.json'),
);
const plan = JSON.parse(planContent.toString('utf8'));
const run = JSON.parse(
  fs.readFileSync(
    path.join(exampleRoot, 'engineering-representative-calibration-run.example.json'),
    'utf8',
  ),
);
const copy = value => JSON.parse(JSON.stringify(value));

function valid(record) {
  return validate(record, plan, planContent).valid;
}

assert.equal(valid(run), true, 'canonical awaiting-authorization run must pass');

const dormantRun = copy(run);
dormantRun.status = 'not_selected';
assert.equal(valid(dormantRun), true, 'an effect-free study may remain dormant and unselected');

const dormantRunWithExecution = copy(dormantRun);
dormantRunWithExecution.cohortRuns[0].outreachOccurred = true;
assert.equal(valid(dormantRunWithExecution), false, 'a dormant study cannot perform outreach');

const missingStatus = copy(run);
delete missingStatus.status;
assert.equal(valid(missingStatus), false, 'missing lifecycle state must fail');

const stalePlan = copy(run);
stalePlan.planBinding.planDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(valid(stalePlan), false, 'stale plan digest must fail');

const detachedScope = copy(run);
detachedScope.candidateScopeRef = 'candidate-scope:detached';
assert.equal(valid(detachedScope), false, 'candidate-scope drift must fail');

const duplicateCohort = copy(run);
duplicateCohort.cohortRuns[1].cohortRef = duplicateCohort.cohortRuns[0].cohortRef;
assert.equal(valid(duplicateCohort), false, 'duplicate cohort identity must fail');

const wrongContract = copy(run);
wrongContract.cohortRuns[0].measurementContractRef =
  wrongContract.cohortRuns[1].measurementContractRef;
assert.equal(valid(wrongContract), false, 'cohort measurement-contract drift must fail');

const duplicateMeasure = copy(run);
duplicateMeasure.measureResults[1].measureRef = duplicateMeasure.measureResults[0].measureRef;
assert.equal(valid(duplicateMeasure), false, 'duplicate measure identity must fail');

const wrongMeasureCohort = copy(run);
wrongMeasureCohort.measureResults[0].cohortRef = wrongMeasureCohort.cohortRuns[1].cohortRef;
assert.equal(valid(wrongMeasureCohort), false, 'measure cohort drift must fail');

const wrongDisposition = copy(run);
wrongDisposition.dataBoundary.dispositionRefs[0] = 'data-disposition:detached';
assert.equal(valid(wrongDisposition), false, 'data-disposition drift must fail');

const pendingWithAuthority = copy(run);
pendingWithAuthority.collectionAuthorization.ownerRef = 'owner:unexpected';
assert.equal(valid(pendingWithAuthority), false, 'pending authorization evidence must fail');

const prohibitedPermission = copy(run);
prohibitedPermission.collectionAuthorization.permittedDataItemRefs = [
  'cohort-data-item:prohibited-payload-catalog',
];
assert.equal(valid(prohibitedPermission), false, 'prohibited item permission must fail');

const unauthorizedOutreach = copy(run);
unauthorizedOutreach.cohortRuns[0].outreachOccurred = true;
assert.equal(valid(unauthorizedOutreach), false, 'unauthorized outreach must fail');

const notStartedWithPayload = copy(run);
notStartedWithPayload.cohortRuns[0].managedRecordRef = 'external-record:unexpected';
notStartedWithPayload.cohortRuns[0].managedRecordDigest = `sha256:${'1'.repeat(64)}`;
assert.equal(valid(notStartedWithPayload), false, 'not-started evidence must fail');

const authorizedWithoutEvidence = copy(run);
authorizedWithoutEvidence.status = 'authorized_not_started';
authorizedWithoutEvidence.collectionAuthorization.decision = 'authorized';
assert.equal(valid(authorizedWithoutEvidence), false, 'authority without evidence must fail');

const observedWithoutEvidence = copy(run);
observedWithoutEvidence.measureResults[0].status = 'observed';
assert.equal(valid(observedWithoutEvidence), false, 'observed measure without evidence must fail');

const unavailableWithEvidence = copy(run);
unavailableWithEvidence.measureResults[0].resultEvidenceRef = 'evidence:unexpected';
unavailableWithEvidence.measureResults[0].resultEvidenceDigest = `sha256:${'2'.repeat(64)}`;
assert.equal(valid(unavailableWithEvidence), false, 'unavailable measure evidence must fail');

const earlyObserved = copy(run);
earlyObserved.measureResults[0].status = 'observed';
earlyObserved.measureResults[0].resultEvidenceRef = 'evidence:sanitized-result';
earlyObserved.measureResults[0].resultEvidenceDigest = `sha256:${'3'.repeat(64)}`;
assert.equal(valid(earlyObserved), false, 'measure evidence before analysis must fail');

const falseSettlement = copy(run);
falseSettlement.status = 'settled';
assert.equal(valid(falseSettlement), false, 'settled run without rights settlement must fail');

const partialPublicationPair = copy(run);
partialPublicationPair.publicationReview.disclosureRiskReviewRef = 'review:disclosure';
assert.equal(valid(partialPublicationPair), false, 'partial publication evidence pair must fail');

const falsePublicationApproval = copy(run);
falsePublicationApproval.publicationReview.decision = 'approved';
assert.equal(valid(falsePublicationApproval), false, 'approval without risk reviews must fail');

const publicationCardinality = copy(run);
publicationCardinality.publicationReview.publishedEvidenceRefs = ['evidence:aggregate'];
assert.equal(valid(publicationCardinality), false, 'publication ref/digest mismatch must fail');

const runtimeEffect = copy(run);
runtimeEffect.externalEffects.runtimeImplementation = 'requested';
assert.equal(valid(runtimeEffect), false, 'runtime effect must fail the report-only contract');

process.stdout.write('engineering-representative-calibration-run contract tests: 23 passed\n');

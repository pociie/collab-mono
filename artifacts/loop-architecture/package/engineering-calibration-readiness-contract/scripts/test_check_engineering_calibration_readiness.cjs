#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_calibration_readiness.cjs');

const base = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/engineering-calibration-readiness.example.json'),
    'utf8',
  ),
);
const copy = () => JSON.parse(JSON.stringify(base));

assert.equal(validate(copy()).valid, true, 'canonical review-ready example must pass');

const preparingFreeze = copy();
preparingFreeze.status = 'preparing_freeze';
for (const field of [
  'candidateDigest',
  'changedPathManifestDigest',
  'validationManifestDigest',
  'policyAndCriteriaDigest',
  'ownershipSettlementDigest',
  'privacyReviewDigest',
  'externalEffectStateDigest',
  'freezeReceiptRef',
  'freezeReceiptDigest',
]) {
  preparingFreeze.candidate[field] = null;
}
preparingFreeze.dispositions.reportOnlySourceCandidate = 'pending_freeze';
assert.equal(
  validate(preparingFreeze).valid,
  true,
  'a tracked candidate may explicitly remain before its external exact freeze',
);

const implementationComplete = JSON.parse(JSON.stringify(preparingFreeze));
implementationComplete.status = 'implementation_complete';
implementationComplete.operationState.selectedSuccessor = 'none';
implementationComplete.operationState.remainingWorkRefs = [];
implementationComplete.operationState.dormantSuccessorRefs =
  implementationComplete.successorOptions.map(option => option.id);
implementationComplete.dispositions.reportOnlySourceCandidate = 'implementation_complete';
assert.equal(
  validate(implementationComplete).valid,
  true,
  'completed requested scope may close while every stronger successor remains dormant',
);

const dormantAsRemaining = JSON.parse(JSON.stringify(implementationComplete));
dormantAsRemaining.operationState.remainingWorkRefs = [
  dormantAsRemaining.operationState.dormantSuccessorRefs[0],
];
assert.equal(
  validate(dormantAsRemaining).valid,
  false,
  'a dormant successor cannot be relabeled as unfinished current work',
);

const implicitFreezeSuccessor = JSON.parse(JSON.stringify(implementationComplete));
implicitFreezeSuccessor.status = 'preparing_freeze';
implicitFreezeSuccessor.dispositions.reportOnlySourceCandidate = 'pending_freeze';
assert.equal(
  validate(implicitFreezeSuccessor).valid,
  false,
  'freeze preparation requires explicit independent-review selection',
);

const hiddenDormantSuccessor = JSON.parse(JSON.stringify(implementationComplete));
hiddenDormantSuccessor.operationState.dormantSuccessorRefs.pop();
assert.equal(
  validate(hiddenDormantSuccessor).valid,
  false,
  'no-selected-successor state must retain every declared option as dormant',
);

const partialFreeze = copy();
partialFreeze.candidate.freezeReceiptDigest = null;
assert.equal(validate(partialFreeze).valid, false, 'partial freeze cannot imply review readiness');

const mechanismAsRepresentative = copy();
mechanismAsRepresentative.calibrationPlanes[0].representative = true;
assert.equal(
  validate(mechanismAsRepresentative).valid,
  false,
  'deterministic fixtures cannot be presented as representative cohort evidence',
);

const unmarkedRepresentativeCohort = copy();
unmarkedRepresentativeCohort.calibrationPlanes[0].evidenceClass = 'representative_cohort';
assert.equal(
  validate(unmarkedRepresentativeCohort).valid,
  false,
  'representative cohort evidence must identify its representative status',
);

const representativeWithoutMeasurement = copy();
representativeWithoutMeasurement.calibrationPlanes[4].measurementContractRef = null;
assert.equal(
  validate(representativeWithoutMeasurement).valid,
  false,
  'representative layers require a declared cohort measurement contract even while unavailable',
);

const nonRepresentativeWithCohort = copy();
nonRepresentativeWithCohort.calibrationPlanes[0].cohortDefinitionRef =
  'cohort-definition:misleading-fixture-population';
assert.equal(
  validate(nonRepresentativeWithCohort).valid,
  false,
  'deterministic evidence cannot carry representative cohort identity',
);

const passWithoutEvidence = copy();
passWithoutEvidence.calibrationPlanes[0].evidenceRefs = [];
assert.equal(validate(passWithoutEvidence).valid, false, 'pass requires evidence');

const unavailableWithPlaneEvidence = copy();
unavailableWithPlaneEvidence.calibrationPlanes[0].result = 'unavailable';
assert.equal(
  validate(unavailableWithPlaneEvidence).valid,
  false,
  'unavailable plane evidence must not be synthesized from fixture results',
);

const observedWithoutEvidence = copy();
observedWithoutEvidence.operationalMeasures[0].status = 'observed';
assert.equal(
  validate(observedWithoutEvidence).valid,
  false,
  'observed operational measure requires owned evidence',
);

const observedWithExactBindings = copy();
Object.assign(observedWithExactBindings.operationalMeasures[0], {
  status: 'observed',
  populationRef: 'population:eligible-decisions-r7',
  windowRef: 'window:2026-08-pilot',
  denominatorRef: 'denominator:eligible-decisions-120',
  coverageRef: 'coverage:119-of-120-attributed',
  evidenceRef: 'evidence:false-allow-observation-r7',
  evidenceDigest: `sha256:${'9'.repeat(64)}`,
});
assert.equal(
  validate(observedWithExactBindings).valid,
  true,
  'observed measures bind population, window, denominator, coverage, and exact evidence together',
);

const observedWithoutDenominator = JSON.parse(JSON.stringify(observedWithExactBindings));
observedWithoutDenominator.operationalMeasures[0].denominatorRef = null;
assert.equal(
  validate(observedWithoutDenominator).valid,
  false,
  'a rate cannot be observed without its denominator identity',
);

const unavailableWithMeasureEvidence = copy();
unavailableWithMeasureEvidence.operationalMeasures[0].evidenceRef =
  'evidence:synthetic-false-allow-rate';
assert.equal(
  validate(unavailableWithMeasureEvidence).valid,
  false,
  'unavailable operational measures cannot carry synthetic evidence',
);

const duplicateDomain = copy();
duplicateDomain.calibrationPlanes[1].domain = 'hitl';
assert.equal(
  validate(duplicateDomain).valid,
  false,
  'each required domain and evidence layer needs current coverage',
);

const missingIndependentLayer = copy();
missingIndependentLayer.calibrationPlanes = missingIndependentLayer.calibrationPlanes.filter(
  plane => plane.evidenceClass !== 'independent_review',
);
assert.equal(
  validate(missingIndependentLayer).valid,
  false,
  'readiness cannot omit the explicitly not-started independent-review layer',
);

const duplicateLayerIdentity = copy();
duplicateLayerIdentity.calibrationPlanes.push(
  JSON.parse(JSON.stringify(duplicateLayerIdentity.calibrationPlanes[4])),
);
duplicateLayerIdentity.calibrationPlanes.at(-1).id = 'calibration-plane:duplicate-hitl-cohort';
assert.equal(
  validate(duplicateLayerIdentity).valid,
  false,
  'one current scope and cohort cannot have two competing evidence planes',
);

const mismatchedRepresentativePlan = copy();
mismatchedRepresentativePlan.representativeCalibrationPlan.cohortDefinitionRefs[0] =
  'cohort-definition:unbound-human-cohort';
assert.equal(
  validate(mismatchedRepresentativePlan).valid,
  false,
  'readiness layers must bind the exact representative-plan cohorts',
);

const wrongScenarioCatalog = copy();
wrongScenarioCatalog.representativeCalibrationPlan.scenarioCatalogRef =
  'catalog:detached-scenario-list';
assert.equal(
  validate(wrongScenarioCatalog).valid,
  false,
  'scenario catalog must resolve through the exact companion plan',
);

const missingPlannedMeasure = copy();
missingPlannedMeasure.representativeCalibrationPlan.measureIds.pop();
assert.equal(
  validate(missingPlannedMeasure).valid,
  false,
  'all readiness operational measures must resolve through the companion plan',
);

const detachedMeasureContract = copy();
detachedMeasureContract.operationalMeasures[0].measurementContractRef =
  'measurement-contract:detached-per-measure-definition';
assert.equal(
  validate(detachedMeasureContract).valid,
  false,
  'operational measures must use the companion plan measurement-contract identity',
);

const reviewWithoutEligibility = copy();
reviewWithoutEligibility.status = 'under_independent_review';
reviewWithoutEligibility.review.status = 'eligible';
assert.equal(
  validate(reviewWithoutEligibility).valid,
  false,
  'review cannot start without exact competence and independence evidence',
);

const underReview = copy();
underReview.status = 'under_independent_review';
underReview.review.status = 'eligible';
underReview.review.candidateDigest = underReview.candidate.candidateDigest;
underReview.review.reviewInputRef = 'review-input:hitl-optimization-gates-r7';
underReview.review.reviewInputDigest = underReview.candidate.freezeReceiptDigest;
underReview.review.criteriaDigest = underReview.candidate.policyAndCriteriaDigest;
underReview.review.reviewerEligibilityRef = 'eligibility:independent-architecture-reviewer-r7';
underReview.review.reviewerEligibilityDigest = `sha256:${'a'.repeat(64)}`;
underReview.review.reviewerIndependenceEvidenceRef = 'independence:writer-reviewer-separation-r7';
underReview.review.reviewerIndependenceEvidenceDigest = `sha256:${'b'.repeat(64)}`;
underReview.review.independentFromWriter = true;
underReview.review.startedAt = '2026-08-19T04:00:00Z';
underReview.review.reviewerAdmission = {
  reviewerRef: 'reviewer:architecture-r7',
  writerRef: 'writer:candidate-r7',
  issuerRef: 'issuer:eligibility-r7',
  subjectDigest: underReview.candidate.candidateDigest,
  eligibilityRef: underReview.review.reviewerEligibilityRef,
  eligibilityDigest: underReview.review.reviewerEligibilityDigest,
  competenceEvidenceRef: 'competence:architecture-r7',
  competenceEvidenceDigest: `sha256:${'1'.repeat(64)}`,
  independenceEvidenceRef: underReview.review.reviewerIndependenceEvidenceRef,
  independenceEvidenceDigest: underReview.review.reviewerIndependenceEvidenceDigest,
  relationshipEvidenceRef: 'relationship:writer-reviewer-r7',
  relationshipEvidenceDigest: `sha256:${'2'.repeat(64)}`,
  assignmentRef: 'assignment:architecture-review-r7',
  taskRef: 'task:architecture-review-r7',
  dispatchRef: 'dispatch:architecture-review-r7',
  methodRef: 'method:independent-architecture-rubric-v1',
  scenarioRefs: ['scenario:exact-candidate-review'],
  correlationKeys: ['correlation:reviewer-runtime-task-r7'],
  validFrom: '2026-08-19T03:00:00Z',
  expiresAt: '2026-08-19T05:00:00Z',
  status: 'eligible',
};
assert.equal(
  validate(underReview).valid,
  true,
  'eligible exact-candidate review may enter its bounded review state',
);

const arbitraryAdmission = JSON.parse(JSON.stringify(underReview));
arbitraryAdmission.review.reviewerAdmission.subjectDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(
  validate(arbitraryAdmission).valid,
  false,
  'opaque-looking admission references cannot replace exact subject binding',
);

const accepted = JSON.parse(JSON.stringify(underReview));
accepted.status = 'reviewed';
accepted.review.status = 'accepted';
accepted.review.verdictRef = 'verdict:report-only-source-candidate-r7';
accepted.review.verdictDigest = `sha256:${'c'.repeat(64)}`;
accepted.review.completedAt = '2026-08-19T04:30:00Z';
accepted.dispositions.reportOnlySourceCandidate = 'accepted';
Object.assign(
  accepted.calibrationPlanes.find(plane => plane.evidenceClass === 'independent_review'),
  {
    result: 'pass',
    evidenceRefs: [accepted.review.verdictRef],
  },
);
assert.equal(
  validate(accepted).valid,
  true,
  'independent exact-candidate verdict may accept only the report-only source candidate',
);

const selfAccepted = JSON.parse(JSON.stringify(accepted));
selfAccepted.review.independentFromWriter = false;
assert.equal(validate(selfAccepted).valid, false, 'writer cannot self-accept the candidate');

const wrongCandidate = JSON.parse(JSON.stringify(accepted));
wrongCandidate.review.candidateDigest = `sha256:${'f'.repeat(64)}`;
assert.equal(validate(wrongCandidate).valid, false, 'verdict must bind the exact frozen candidate');

const wrongReviewInput = JSON.parse(JSON.stringify(accepted));
wrongReviewInput.review.reviewInputDigest = `sha256:${'d'.repeat(64)}`;
assert.equal(
  validate(wrongReviewInput).valid,
  false,
  'review must bind the exact external freeze receipt digest',
);

const wrongCriteria = JSON.parse(JSON.stringify(accepted));
wrongCriteria.review.criteriaDigest = `sha256:${'e'.repeat(64)}`;
assert.equal(
  validate(wrongCriteria).valid,
  false,
  'review criteria must match the policy and criteria frozen with the candidate',
);

const completionBeforeStart = JSON.parse(JSON.stringify(accepted));
completionBeforeStart.review.completedAt = '2026-08-19T03:30:00Z';
assert.equal(
  validate(completionBeforeStart).valid,
  false,
  'independent review completion cannot precede its exact start',
);

const inventedIndependentPass = copy();
inventedIndependentPass.calibrationPlanes.find(
  plane => plane.evidenceClass === 'independent_review',
).result = 'pass';
assert.equal(
  validate(inventedIndependentPass).valid,
  false,
  'an unstarted review cannot be projected as independent pass evidence',
);

const unresolvedMandatory = JSON.parse(JSON.stringify(accepted));
unresolvedMandatory.review.findingRefs = ['finding:mandatory-owner-loss'];
unresolvedMandatory.review.mandatoryFindingRefs = ['finding:mandatory-owner-loss'];
unresolvedMandatory.review.unresolvedMandatoryFindingRefs = ['finding:mandatory-owner-loss'];
assert.equal(
  validate(unresolvedMandatory).valid,
  false,
  'acceptance cannot retain unresolved mandatory findings',
);

const dispositionAheadOfReview = copy();
dispositionAheadOfReview.dispositions.reportOnlySourceCandidate = 'accepted';
assert.equal(
  validate(dispositionAheadOfReview).valid,
  false,
  'source disposition cannot move ahead of independent review',
);

const collapsedAssuranceOwner = copy();
collapsedAssuranceOwner.assuranceOwnerRefs.controlTransitionRef =
  collapsedAssuranceOwner.assuranceOwnerRefs.authorityTransitionRef;
assert.equal(
  validate(collapsedAssuranceOwner).valid,
  false,
  'review competence, authority, and control transition responsibilities stay distinct',
);

const runtimeAdoption = copy();
runtimeAdoption.dispositions.runtimeAdapterAdoption = 'accepted';
assert.equal(
  validate(runtimeAdoption).valid,
  false,
  'report-only readiness cannot adopt a runtime adapter',
);

const automaticSuccessor = copy();
automaticSuccessor.successorOptions[0].selected = true;
assert.equal(
  validate(automaticSuccessor).valid,
  false,
  'readiness evidence cannot select or activate a successor',
);

process.stdout.write('engineering-calibration-readiness contract tests: 38 passed\n');

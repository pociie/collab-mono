#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_representative_calibration_plan.cjs');

const base = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/engineering-representative-calibration-plan.example.json'),
    'utf8',
  ),
);
const copy = () => JSON.parse(JSON.stringify(base));

assert.equal(validate(copy()).valid, true, 'canonical pre-collection calibration plan must pass');

const duplicateCohort = copy();
duplicateCohort.cohorts[1].id = duplicateCohort.cohorts[0].id;
assert.equal(validate(duplicateCohort).valid, false, 'cohort identities must be unique');

const inferredLiteracyWithoutEvidence = copy();
inferredLiteracyWithoutEvidence.engineeringUserProjections[0].literacyAssessments[0].level =
  'apply';
inferredLiteracyWithoutEvidence.engineeringUserProjections[0].literacyAssessments[0].basis =
  'user_declared';
assert.equal(
  validate(inferredLiteracyWithoutEvidence).valid,
  false,
  'a personalized projection cannot infer literacy without bounded evidence',
);

const missingLiteracyDimension = copy();
missingLiteracyDimension.engineeringUserProjections[0].literacyAssessments.pop();
assert.equal(
  validate(missingLiteracyDimension).valid,
  false,
  'all bounded AI and data-literacy dimensions must remain explicit',
);

const reviewerOrderDrift = copy();
reviewerOrderDrift.reviewComposition.stages[2].order = 4;
assert.equal(
  validate(reviewerOrderDrift).valid,
  false,
  'review composition must preserve its ordered assurance DAG',
);

const collapsedReviewerProfiles = copy();
collapsedReviewerProfiles.reviewComposition.stages[3].agentProfileRef =
  collapsedReviewerProfiles.reviewComposition.stages[2].agentProfileRef;
assert.equal(
  validate(collapsedReviewerProfiles).valid,
  false,
  'separated assurance responsibilities cannot collapse onto one reusable profile',
);

const selfAssignedIndependentReviewer = copy();
selfAssignedIndependentReviewer.operatingRoleBindings.find(
  item => item.role === 'independent_reviewer',
).assigneeRef = 'engineering-user:judangs';
selfAssignedIndependentReviewer.operatingRoleBindings.find(
  item => item.role === 'independent_reviewer',
).assignmentStatus = 'assigned';
assert.equal(
  validate(selfAssignedIndependentReviewer).valid,
  false,
  'the current candidate owner cannot self-assign independent review',
);

const unassignedCurrentCollectionOwner = copy();
unassignedCurrentCollectionOwner.operatingRoleBindings.find(
  item => item.role === 'collection_owner',
).assigneeRef = null;
unassignedCurrentCollectionOwner.operatingRoleBindings.find(
  item => item.role === 'collection_owner',
).assignmentStatus = 'unassigned';
assert.equal(
  validate(unassignedCurrentCollectionOwner).valid,
  false,
  'current compatible roles must preserve the explicit judangs binding',
);

const multipleSingleUserParticipants = copy();
multipleSingleUserParticipants.studyDesigns[0].participantCount = 2;
assert.equal(
  validate(multipleSingleUserParticipants).valid,
  false,
  'single-user calibration cannot imply a multi-person sample',
);

const representativeSelfPilot = copy();
representativeSelfPilot.studyDesigns[0].representative = true;
assert.equal(
  validate(representativeSelfPilot).valid,
  false,
  'self-pilot evidence cannot become representative evidence',
);

const crossUserSelfPilotClaim = copy();
crossUserSelfPilotClaim.studyDesigns[0].generalizationEffect = 'cross_user_claim';
assert.equal(
  validate(crossUserSelfPilotClaim).valid,
  false,
  'single-user calibration cannot claim cross-user generalization',
);

const providerSelfPilotBinding = copy();
providerSelfPilotBinding.studyDesigns[0].domainBindings[1].domain = 'gate';
assert.equal(
  validate(providerSelfPilotBinding).valid,
  false,
  'single-user calibration cannot substitute for provider runtime evidence',
);

const mismatchedSelfPilotBinding = copy();
mismatchedSelfPilotBinding.studyDesigns[0].domainBindings[1].rubricProfileRef =
  mismatchedSelfPilotBinding.rubricProfiles[0].id;
assert.equal(
  validate(mismatchedSelfPilotBinding).valid,
  false,
  'single-user study bindings must close over the same-domain rubric',
);

const missingSingleUserLimitation = copy();
missingSingleUserLimitation.studyDesigns[0].limitationRefs =
  missingSingleUserLimitation.studyDesigns[0].limitationRefs.filter(
    ref => ref !== 'limitation:independent-review-still-required',
  );
assert.equal(
  validate(missingSingleUserLimitation).valid,
  false,
  'self-pilot evidence cannot replace independent review',
);

const mislabeledObservationalSelfPilot = copy();
mislabeledObservationalSelfPilot.studyDesigns[0].statisticalAnalysis.designLabel = 'n_of_1_trial';
assert.equal(
  validate(mislabeledObservationalSelfPilot).valid,
  false,
  'an observational repeated-measures self-pilot cannot inherit an N-of-1 trial label',
);

const transportedSingleUser = copy();
transportedSingleUser.studyDesigns[0].statisticalAnalysis.targetPopulationRef =
  'target-population:engineering-users';
assert.equal(
  validate(transportedSingleUser).valid,
  false,
  'single-user evidence cannot manufacture target-population transportability',
);

const missingProviderEvidenceUpgrade = copy();
missingProviderEvidenceUpgrade.studyDesigns[0].statisticalAnalysis.futureEvidenceUpgradeRefs =
  missingProviderEvidenceUpgrade.studyDesigns[0].statisticalAnalysis.futureEvidenceUpgradeRefs.filter(
    ref => ref !== 'upgrade:provider-shadow-false-decision-bounds',
  );
assert.equal(
  validate(missingProviderEvidenceUpgrade).valid,
  false,
  'self-pilot planning must retain a separate provider-error evidence path',
);

const compensatingRubricHardRule = copy();
compensatingRubricHardRule.rubricProfiles[0].hardConstraints[0].nonCompensatory = false;
assert.equal(
  validate(compensatingRubricHardRule).valid,
  false,
  'hard rubric constraints cannot become compensatory',
);

const crossDomainRubric = copy();
crossDomainRubric.rubricProfiles[1].cohortDefinitionRef = crossDomainRubric.cohorts[0].id;
assert.equal(
  validate(crossDomainRubric).valid,
  false,
  'rubric profiles must bind their same-domain cohort and measurement contract',
);

const undeclaredRubricObservation = copy();
undeclaredRubricObservation.rubricProfiles[0].criteria[0].observationRefs = [
  'metric:invented-human-quality',
];
assert.equal(
  validate(undeclaredRubricObservation).valid,
  false,
  'rubric criteria cannot consume undeclared observations',
);

const missingCohortMetric = copy();
missingCohortMetric.observationArchitecture.metricDefinitions.pop();
assert.equal(
  validate(missingCohortMetric).valid,
  false,
  'each cohort requires its complete bounded metric vector',
);

const rawTrackedPayload = copy();
rawTrackedPayload.observationArchitecture.filesystemRoutes.find(
  item => item.id === 'filesystem-route:tracked-sanitized-evidence',
).rawPayloadAllowed = true;
assert.equal(
  validate(rawTrackedPayload).valid,
  false,
  'tracked representative evidence cannot allow raw payloads',
);

const collapsedFilesystemRoute = copy();
collapsedFilesystemRoute.observationArchitecture.filesystemRoutes.find(
  item => item.id === 'filesystem-route:ephemeral-transform',
).trackingPolicy = 'external_managed_only';
assert.equal(
  validate(collapsedFilesystemRoute).valid,
  false,
  'managed, referenced, ephemeral, and sanitized routes cannot collapse',
);

const compensatingDataDisposition = copy();
compensatingDataDisposition.dataGovernance.dispositionClasses[4].centralRetention = 'required';
assert.equal(
  validate(compensatingDataDisposition).valid,
  false,
  'prohibited data cannot become centrally managed data',
);

const unclassifiedDataItem = copy();
unclassifiedDataItem.dataGovernance.dataItemDefinitions[0].dispositionClassRef =
  'data-disposition:invented';
assert.equal(
  validate(unclassifiedDataItem).valid,
  false,
  'every cohort data item needs one declared disposition',
);

const missingDomainCohort = copy();
missingDomainCohort.cohorts[1].domain = 'hitl';
assert.equal(validate(missingDomainCohort).valid, false, 'each domain needs exactly one cohort');

const wrongSubjectKind = copy();
wrongSubjectKind.cohorts[0].subjectKind = 'provider_resource';
assert.equal(validate(wrongSubjectKind).valid, false, 'domain and subject kind must agree');

const missingHumanConsent = copy();
missingHumanConsent.cohorts[0].consentRequired = false;
missingHumanConsent.cohorts[0].consentPolicyRef = null;
assert.equal(validate(missingHumanConsent).valid, false, 'human cohort requires explicit consent');

const inventedProviderConsent = copy();
inventedProviderConsent.cohorts[2].consentRequired = true;
inventedProviderConsent.cohorts[2].consentPolicyRef = 'consent:not-a-provider-resource-concept';
assert.equal(
  validate(inventedProviderConsent).valid,
  false,
  'provider resources do not use human consent',
);

const preCollectionEvidence = copy();
preCollectionEvidence.cohorts[0].resultEvidenceRefs = ['evidence:invented-human-result'];
assert.equal(
  validate(preCollectionEvidence).valid,
  false,
  'pre-collection cohort cannot claim results',
);

const unavailableWithoutLimitation = copy();
unavailableWithoutLimitation.cohorts[0].limitationRefs = [];
assert.equal(
  validate(unavailableWithoutLimitation).valid,
  false,
  'unavailable cohort needs a limitation',
);

const mismatchedCohort = copy();
mismatchedCohort.measurementContracts[0].cohortDefinitionRef = mismatchedCohort.cohorts[1].id;
assert.equal(
  validate(mismatchedCohort).valid,
  false,
  'measurement contract must bind its domain cohort',
);

const causalWithoutAssignment = copy();
causalWithoutAssignment.measurementContracts[1].measureSpecifications[0].claimCeiling =
  'randomized';
assert.equal(
  validate(causalWithoutAssignment).valid,
  false,
  'causal ceiling requires assignment policy',
);

const incompleteDistribution = copy();
incompleteDistribution.measurementContracts[0].measureSpecifications[0].tailSignals.pop();
assert.equal(
  validate(incompleteDistribution).valid,
  false,
  'distribution must preserve all tail and queue signals',
);

const tailsOnRate = copy();
tailsOnRate.measurementContracts[2].measureSpecifications[0].tailSignals = ['p50'];
assert.equal(validate(tailsOnRate).valid, false, 'rate cannot carry distribution tail signals');

const duplicateMeasure = copy();
duplicateMeasure.measurementContracts[2].measureSpecifications[1].id =
  duplicateMeasure.measurementContracts[2].measureSpecifications[0].id;
assert.equal(validate(duplicateMeasure).valid, false, 'measure identity belongs to one contract');

const missingMeasure = copy();
missingMeasure.measurementContracts[2].measureSpecifications.pop();
assert.equal(validate(missingMeasure).valid, false, 'all readiness measures require definitions');

const fixtureAsRepresentative = copy();
fixtureAsRepresentative.scenarios[0].representative = true;
assert.equal(
  validate(fixtureAsRepresentative).valid,
  false,
  'fixture cannot claim representative evidence',
);

const representativeWithEvidence = copy();
representativeWithEvidence.scenarios[1].evidenceRefs = ['evidence:synthetic-human-rate'];
assert.equal(
  validate(representativeWithEvidence).valid,
  false,
  'unavailable cohort cannot carry result evidence',
);

const missingRepresentativeScenario = copy();
missingRepresentativeScenario.scenarios[1].evidenceClass = 'deterministic_fixture';
missingRepresentativeScenario.scenarios[1].representative = false;
missingRepresentativeScenario.scenarios[1].runtimeRequired = false;
missingRepresentativeScenario.scenarios[1].result = 'pass';
missingRepresentativeScenario.scenarios[1].evidenceRefs = ['evidence:duplicate-fixture'];
assert.equal(
  validate(missingRepresentativeScenario).valid,
  false,
  'each domain needs both evidence classes',
);

const missingCoverage = copy();
for (const scenario of missingCoverage.scenarios.filter(item => item.domain === 'hitl')) {
  scenario.coverageTags = scenario.coverageTags.filter(tag => tag !== 'accessibility');
}
assert.equal(
  validate(missingCoverage).valid,
  false,
  'required Phase 50 scenario coverage cannot disappear',
);

const missingScenarioRefs = copy();
delete missingScenarioRefs.scenarios[0].scenarioRefs;
assert.equal(
  validate(missingScenarioRefs).valid,
  false,
  'each corpus must enumerate its leaf scenario identities',
);

const duplicateScenarioRef = copy();
duplicateScenarioRef.scenarios[1].scenarioRefs[0] =
  duplicateScenarioRef.scenarios[0].scenarioRefs[0];
assert.equal(
  validate(duplicateScenarioRef).valid,
  false,
  'one leaf scenario cannot appear in competing corpora',
);

const duplicateScenarioCorpus = copy();
duplicateScenarioCorpus.scenarios.push(copy().scenarios[0]);
duplicateScenarioCorpus.scenarios.at(-1).id =
  'calibration-scenario:second-hitl-deterministic-corpus';
duplicateScenarioCorpus.scenarios.at(-1).scenarioRefs = ['scenario:second-hitl-deterministic'];
assert.equal(
  validate(duplicateScenarioCorpus).valid,
  false,
  'one domain and evidence class cannot have competing scenario corpora',
);

const runtimeImplementation = copy();
runtimeImplementation.dispositions.runtimeImplementation = 'selected';
assert.equal(
  validate(runtimeImplementation).valid,
  false,
  'plan cannot select runtime implementation',
);

const humanOutreach = copy();
humanOutreach.dispositions.humanOutreach = 'started';
assert.equal(validate(humanOutreach).valid, false, 'plan cannot start human outreach');

process.stdout.write('engineering-representative-calibration-plan contract tests: 46 passed\n');

#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_optimization.cjs');

const base = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/engineering-optimization.example.json'),
    'utf8',
  ),
);
const catalog = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../vocabularies/engineering-optimization-criterion-catalog.json'),
    'utf8',
  ),
);
const personalizationCalibration = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../fixtures/personalization-calibration-fixtures.json'),
    'utf8',
  ),
);
const copy = () => JSON.parse(JSON.stringify(base));

assert.equal(validate(copy()).valid, true, 'canonical example must pass');

const singleUserPopulationClaim = copy();
singleUserPopulationClaim.preferenceInference.generalizationClaim = 'descriptive_target_population';
singleUserPopulationClaim.preferenceInference.targetPopulationRef =
  'target-population:engineering-users';
assert.equal(
  validate(singleUserPopulationClaim).valid,
  false,
  'one participant cannot be statistically promoted into a population claim',
);

const missingTargetPopulation = copy();
missingTargetPopulation.preferenceInference.generalizationClaim = 'descriptive_target_population';
missingTargetPopulation.preferenceInference.participantCount = 4;
assert.equal(
  validate(missingTargetPopulation).valid,
  false,
  'a population claim requires an exact target-population reference',
);

const pairwiseEstimatorWithoutPairwiseDesign = copy();
pairwiseEstimatorWithoutPairwiseDesign.preferenceInference.estimator = 'bradley_terry';
pairwiseEstimatorWithoutPairwiseDesign.preferenceInference.elicitationDesign =
  'direct_allocation_seed';
assert.equal(
  validate(pairwiseEstimatorWithoutPairwiseDesign).valid,
  false,
  'paired-comparison estimation requires paired-comparison observations',
);

const unknownDependenceWinner = copy();
unknownDependenceWinner.preferenceInference.dependenceModel = 'unknown';
assert.equal(
  validate(unknownDependenceWinner).valid,
  false,
  'unknown within-person dependence cannot support an automatic winner',
);
assert.ok(
  catalog.protectedCriterionFamilies.includes('authority') &&
    catalog.opposingCharacteristicPairs.some(pair => pair.join(':') === 'speed:assurance'),
  'catalog must preserve protected criteria and opposing characteristic pairs',
);

const compensation = copy();
compensation.candidates[0].performance[0].passed = false;
assert.equal(
  validate(compensation).valid,
  false,
  'preference cannot compensate for a hard failure',
);

const protectedWeight = copy();
protectedWeight.compatibleModels[0].weights['criterion:safety'] = 0.1;
protectedWeight.compatibleModels[0].weights['criterion:maintainability'] = 0.5;
assert.equal(
  validate(protectedWeight).valid,
  false,
  'protected criterion cannot receive a preference weight',
);

const mismatchedContext = copy();
mismatchedContext.preferenceEvidence[0].contextDigest = `sha256:${'9'.repeat(64)}`;
assert.equal(validate(mismatchedContext).valid, false, 'context-mismatched preference must fail');

const rankReversal = copy();
rankReversal.compatibleModels[0].weights = {
  'criterion:maintainability': 0.4,
  'criterion:delivery-speed': 0.6,
};
rankReversal.preferenceEvidence[0].importance = [0.4, 0.7];
rankReversal.preferenceEvidence[1].importance = [0.3, 0.6];
assert.equal(
  validate(rankReversal).valid,
  false,
  'unstable point set cannot retain a robust recommendation',
);

const weakCausal = copy();
weakCausal.experiment.acceptedOutcomeJoin.edgeRefs.pop();
assert.equal(
  validate(weakCausal).valid,
  false,
  'attributable claim requires exact accepted-outcome join',
);

const inventedEmergence = copy();
inventedEmergence.characteristicCompositions[0].endToEndEvidenceRefs.pop();
assert.equal(validate(inventedEmergence).valid, false, 'emergent value needs end-to-end evidence');

const direction = copy();
direction.criteria[1].direction = 'pass';
assert.equal(
  validate(direction).valid,
  false,
  'objective direction and scale semantics must match',
);

const pareto = copy();
pareto.robustAssessment.paretoCandidateIds.pop();
assert.equal(validate(pareto).valid, false, 'declared Pareto set must match candidate performance');

const historical = copy();
historical.experiment.designClass = 'historical_observation';
assert.equal(
  validate(historical).valid,
  false,
  'historical observation cannot support an attributable claim',
);

const tail = copy();
tail.distributionEvidence.scope = 'task';
assert.equal(
  validate(tail).valid,
  false,
  'distribution denominator and scope cannot collapse across the decision context',
);

const expired = copy();
expired.preferenceEvidence[0].expiresAt = '2026-08-19T08:30:00Z';
assert.equal(validate(expired).valid, false, 'stale preference evidence must fail');

const correction = copy();
correction.preferenceEvidence[0].sourceClass = 'explicit_correction';
assert.equal(validate(correction).valid, false, 'explicit correction requires exact lineage');

const explicitPrecedence = copy();
explicitPrecedence.preferenceEvidence.push({
  ...explicitPrecedence.preferenceEvidence[0],
  id: 'preference:pilot-a-maintainability-implicit',
  sourceClass: 'consented_implicit',
  importance: [0, 0.1],
});
assert.equal(
  validate(explicitPrecedence).valid,
  true,
  'current explicit task preference must take precedence over implicit observation',
);

const strongLowImportance = copy();
strongLowImportance.preferenceEvidence[1].evidenceStrength = [1, 1];
assert.equal(
  validate(strongLowImportance).valid,
  true,
  'strong evidence must not automatically increase declared importance',
);

const missingObjectiveWeight = copy();
missingObjectiveWeight.compatibleModels[0].weights = {
  'criterion:maintainability': 1,
};
assert.equal(
  validate(missingObjectiveWeight).valid,
  false,
  'a preference model cannot hide an optimization objective',
);

const missingNormalizedUtility = copy();
missingNormalizedUtility.candidates[0].performance[1].utilityValue = null;
assert.equal(
  validate(missingNormalizedUtility).valid,
  false,
  'weighted objectives require normalized higher-is-better utility',
);

const wrongPossibleWinners = copy();
wrongPossibleWinners.robustAssessment.possibleWinnerIds = ['candidate:fast-cross-boundary-route'];
assert.equal(
  validate(wrongPossibleWinners).valid,
  false,
  'possible winners must be recomputed from every compatible model',
);

const weakPreferenceEvidence = copy();
weakPreferenceEvidence.preferenceEvidence[0].evidenceStrength = [0.2, 0.4];
assert.equal(
  validate(weakPreferenceEvidence).valid,
  false,
  'weak preference evidence cannot retain an automatic robust winner',
);

const representableConflict = copy();
representableConflict.preferenceEvidence.push({
  ...representableConflict.preferenceEvidence[0],
  id: 'preference:pilot-a-maintainability-conflict',
  importance: [0.5, 0.6],
});
representableConflict.robustAssessment.preferenceConflictRefs = [
  'preference-conflict:maintainability',
];
representableConflict.robustAssessment.recommendedCandidateId = null;
representableConflict.robustAssessment.necessaryWinner = false;
representableConflict.disposition = 'human_decision_required';
assert.equal(
  validate(representableConflict).valid,
  true,
  'same-precedence conflict is valid only when preserved and routed without auto-selection',
);

const dynamicShadow = copy();
dynamicShadow.dynamicCriteria.push({
  criterionId: 'criterion:maintainability',
  admittedKind: 'optimization_objective',
  contextDigest: dynamicShadow.context.digest,
  provenanceRef: 'provenance:generated-maintainability',
  consentRef: 'consent:pilot-a-r4',
  measurementRef: 'measurement:maintainability-r4',
  distinctFromCriterionRefs: ['criterion:maintainability'],
  stabilityRef: 'stability:maintainability-r4',
  scaleDirectionReviewRef: 'scale-review:maintainability-r4',
  expiry: '2026-09-19T08:00:00Z',
  correctionRef: 'correction:maintainability-r4',
  downstreamValidationRef: 'validation:maintainability-r4',
});
assert.equal(
  validate(dynamicShadow).valid,
  false,
  'dynamic criterion cannot avoid separation from protected criteria or cite itself as proof',
);

const invalidTradeoff = copy();
invalidTradeoff.tradeoffPairs[0].rightCriterionId = 'criterion:maintainability';
assert.equal(
  validate(invalidTradeoff).valid,
  false,
  'tradeoff pair requires two distinct optimization objectives',
);

assert.equal(
  personalizationCalibration.schemaVersion,
  'engineering-optimization-personalization-calibration/v1',
  'personalization calibration corpus must remain versioned',
);
assert.deepEqual(
  personalizationCalibration.cases.map(item => item.id).sort(),
  [
    'personalization-calibration:characteristic-interference',
    'personalization-calibration:compatible-model-rank-reversal',
    'personalization-calibration:correction-withdrawal',
    'personalization-calibration:dynamic-criterion-shadows-hard-rule',
    'personalization-calibration:explicit-implicit-conflict',
    'personalization-calibration:point-weight-as-truth',
    'personalization-calibration:preference-before-eligibility',
    'personalization-calibration:scope-purpose-impact-drift',
    'personalization-calibration:single-user-population-promotion',
    'personalization-calibration:strong-evidence-low-importance',
    'personalization-calibration:unknown-within-person-dependence',
    'personalization-calibration:weak-evidence-high-estimate',
  ],
  'personalization corpus must cover context, conflict, strength, robustness, correction, and composition',
);
assert.equal(
  personalizationCalibration.cases.every(item => item.eligibilityBeforePreference),
  true,
  'every personalization path must apply preference only after eligibility',
);
assert.equal(
  personalizationCalibration.cases.every(item => item.importanceEvidenceSeparated),
  true,
  'importance and evidence strength must remain separate in every calibration path',
);
assert.equal(
  personalizationCalibration.cases.find(
    item => item.id === 'personalization-calibration:strong-evidence-low-importance',
  ).expectedDisposition,
  'narrow_confidence_without_raising_importance',
  'strong evidence may narrow confidence without increasing importance',
);
assert.equal(
  personalizationCalibration.cases.find(
    item => item.id === 'personalization-calibration:weak-evidence-high-estimate',
  ).automaticWinnerAllowed,
  false,
  'weak evidence and high estimated importance cannot create an automatic winner',
);
assert.equal(
  personalizationCalibration.cases.find(
    item => item.id === 'personalization-calibration:compatible-model-rank-reversal',
  ).expectedDisposition,
  'unstable_no_single_recommendation',
  'rank reversal must prevent a single personalized recommendation',
);
assert.equal(
  personalizationCalibration.cases
    .filter(item =>
      [
        'personalization-calibration:dynamic-criterion-shadows-hard-rule',
        'personalization-calibration:characteristic-interference',
      ].includes(item.id),
    )
    .every(item => item.automaticWinnerAllowed === false),
  true,
  'dynamic hard-rule shadowing and unverified composition must remain non-promotable',
);

process.stdout.write('engineering-optimization contract tests: 35 passed\n');

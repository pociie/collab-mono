#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/engineering-optimization.schema.json'), 'utf8'),
);
const REQUIRED_JOIN_EDGES = new Set([
  'join:input-to-routing',
  'join:routing-to-candidate',
  'join:candidate-to-accepted-outcome',
]);
const PRECEDENCE = [
  'explicit_correction',
  'task_specific_statement',
  'confirmed_profile',
  'consented_pairwise',
  'calibrated_contextual_model',
  'consented_implicit',
  'declared_default',
];

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function unique(values) {
  return new Set(values).size === values.length;
}

function validate(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addFormat('date-time', value => Number.isFinite(Date.parse(value)));
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('OPT-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const inference = record.preferenceInference;
  const populationClaim = [
    'descriptive_target_population',
    'attributable_target_population',
  ].includes(inference.generalizationClaim);
  if (inference.participantCount === 1 && populationClaim) {
    findings.push(
      issue(
        'OPT-INFERENCE-001',
        'one participant cannot support a target-population personalization claim',
      ),
    );
  }
  if (populationClaim !== Boolean(inference.targetPopulationRef)) {
    findings.push(
      issue(
        'OPT-INFERENCE-002',
        'target-population claims and target-population evidence references must be declared together',
      ),
    );
  }
  if (
    inference.estimator === 'bradley_terry' &&
    !['randomized_pairwise', 'mixed'].includes(inference.elicitationDesign)
  ) {
    findings.push(
      issue('OPT-INFERENCE-003', 'Bradley-Terry estimation requires a pairwise elicitation design'),
    );
  }
  if (
    inference.estimator === 'bayesian_hierarchical' &&
    populationClaim &&
    inference.participantCount < 2
  ) {
    findings.push(
      issue(
        'OPT-INFERENCE-004',
        'a hierarchical population claim requires observations from more than one participant',
      ),
    );
  }
  if (inference.dependenceModel === 'unknown' && record.disposition === 'robust_recommendation') {
    findings.push(
      issue(
        'OPT-INFERENCE-005',
        'unknown repeated-observation dependence cannot support an automatic robust recommendation',
      ),
    );
  }

  const criteria = new Map(record.criteria.map(item => [item.id, item]));
  const candidates = new Map(record.candidates.map(item => [item.id, item]));
  if (!unique([...criteria.keys()]) || !unique([...candidates.keys()])) {
    findings.push(issue('OPT-IDENTITY-001', 'criteria and candidate identities must be unique'));
  }

  const computedEligible = [];
  for (const criterion of record.criteria) {
    if (criterion.kind === 'hard_constraint' && criterion.direction !== 'pass') {
      findings.push(
        issue('OPT-CRITERION-001', `${criterion.id} hard constraint must use pass direction`),
      );
    }
    if (criterion.kind === 'optimization_objective' && criterion.direction === 'pass') {
      findings.push(
        issue(
          'OPT-CRITERION-002',
          `${criterion.id} objective requires maximize or minimize direction`,
        ),
      );
    }
    if (
      (criterion.kind === 'optimization_objective' && criterion.utilityScaleRef === null) ||
      (criterion.kind !== 'optimization_objective' && criterion.utilityScaleRef !== null)
    ) {
      findings.push(
        issue(
          'OPT-CRITERION-004',
          `${criterion.id} utility scale must exist only for optimization objectives`,
        ),
      );
    }
    if (criterion.kind === 'minimum_floor' && criterion.minimum === null) {
      findings.push(
        issue('OPT-CRITERION-003', `${criterion.id} minimum floor requires a numeric minimum`),
      );
    }
  }
  for (const candidate of record.candidates) {
    const performance = new Map(candidate.performance.map(item => [item.criterionId, item]));
    if (!unique(candidate.performance.map(item => item.criterionId))) {
      findings.push(
        issue('OPT-PERFORMANCE-001', `duplicate performance criterion for ${candidate.id}`),
      );
    }
    for (const observation of candidate.performance) {
      const criterion = criteria.get(observation.criterionId);
      if (!criterion) {
        findings.push(
          issue(
            'OPT-PERFORMANCE-003',
            `${candidate.id} has an observation for unknown criterion ${observation.criterionId}`,
          ),
        );
        continue;
      }
      if (
        (criterion.kind === 'optimization_objective' && observation.utilityValue === null) ||
        (criterion.kind !== 'optimization_objective' && observation.utilityValue !== null)
      ) {
        findings.push(
          issue(
            'OPT-UTILITY-002',
            `${candidate.id} utility value must exist only for optimization objectives`,
          ),
        );
      }
      if (observation.uncertainty && observation.uncertainty[0] > observation.uncertainty[1]) {
        findings.push(
          issue('OPT-INTERVAL-002', `${candidate.id} has reversed performance uncertainty`),
        );
      }
    }
    let eligible = true;
    for (const criterion of record.criteria) {
      const observation = performance.get(criterion.id);
      if (!observation) {
        eligible = false;
        findings.push(issue('OPT-PERFORMANCE-002', `${candidate.id} is missing ${criterion.id}`));
        continue;
      }
      if (criterion.kind === 'hard_constraint' && observation.passed !== true) eligible = false;
      if (
        criterion.kind === 'minimum_floor' &&
        (observation.value === null || observation.value < criterion.minimum)
      ) {
        eligible = false;
      }
    }
    if (candidate.declaredEligible !== eligible) {
      findings.push(
        issue(
          'OPT-ELIGIBILITY-001',
          `${candidate.id} declared eligibility differs from protected criteria`,
        ),
      );
    }
    if (eligible) computedEligible.push(candidate.id);
  }
  const declaredEligible = [...record.robustAssessment.eligibleCandidateIds].sort();
  if (JSON.stringify(declaredEligible) !== JSON.stringify(computedEligible.sort())) {
    findings.push(
      issue(
        'OPT-ELIGIBILITY-002',
        'robust assessment eligible set is not the computed feasible set',
      ),
    );
  }

  const objectiveCriteria = record.criteria.filter(item => item.kind === 'optimization_objective');
  function dominates(leftId, rightId) {
    const left = new Map(
      candidates.get(leftId).performance.map(item => [item.criterionId, item.value]),
    );
    const right = new Map(
      candidates.get(rightId).performance.map(item => [item.criterionId, item.value]),
    );
    let strictlyBetter = false;
    for (const criterion of objectiveCriteria) {
      const leftValue = left.get(criterion.id);
      const rightValue = right.get(criterion.id);
      if (leftValue === null || rightValue === null) return false;
      const comparison =
        criterion.direction === 'minimize' ? rightValue - leftValue : leftValue - rightValue;
      if (comparison < 0) return false;
      if (comparison > 0) strictlyBetter = true;
    }
    return strictlyBetter;
  }
  const paretoCandidateIds = computedEligible
    .filter(candidateId =>
      computedEligible.every(
        otherId => otherId === candidateId || !dominates(otherId, candidateId),
      ),
    )
    .sort();
  if (
    JSON.stringify(paretoCandidateIds) !==
    JSON.stringify([...record.robustAssessment.paretoCandidateIds].sort())
  ) {
    findings.push(
      issue('OPT-PARETO-001', 'declared Pareto set differs from candidate performance'),
    );
  }

  const preferenceById = new Map(record.preferenceEvidence.map(item => [item.id, item]));
  const preferenceCandidates = new Map();
  for (const preference of record.preferenceEvidence) {
    if (preference.contextDigest !== record.context.digest) {
      findings.push(issue('OPT-CONTEXT-001', `${preference.id} is bound to another context`));
    }
    if (
      preference.importance[0] > preference.importance[1] ||
      preference.evidenceStrength[0] > preference.evidenceStrength[1]
    ) {
      findings.push(issue('OPT-INTERVAL-001', `${preference.id} has a reversed interval`));
    }
    if (Date.parse(preference.observedAt) >= Date.parse(preference.expiresAt)) {
      findings.push(issue('OPT-EXPIRY-001', `${preference.id} has invalid evidence lifetime`));
    }
    if (Date.parse(preference.expiresAt) <= Date.parse(record.context.evaluatedAt)) {
      findings.push(issue('OPT-EXPIRY-002', `${preference.id} is stale at evaluation time`));
    }
    if (
      (preference.sourceClass === 'explicit_correction' ||
        ['corrected', 'withdrawn'].includes(preference.status)) &&
      (!preference.correctionOf || !preferenceById.has(preference.correctionOf))
    ) {
      findings.push(issue('OPT-CORRECTION-001', `${preference.id} correction lacks lineage`));
    }
    if (
      (preference.status === 'corrected' && preference.sourceClass !== 'explicit_correction') ||
      (preference.sourceClass === 'explicit_correction' && preference.status !== 'corrected')
    ) {
      findings.push(
        issue('OPT-CORRECTION-002', `${preference.id} correction status and source class differ`),
      );
    }
    const criterion = criteria.get(preference.criterionId);
    if (!criterion || criterion.kind !== 'optimization_objective') {
      findings.push(
        issue('OPT-PREFERENCE-001', 'preference may bind only an optimization objective'),
      );
    }
    if (preference.status !== 'withdrawn') {
      const candidatesForCriterion = preferenceCandidates.get(preference.criterionId) || [];
      candidatesForCriterion.push({
        rank: PRECEDENCE.indexOf(preference.sourceClass),
        item: preference,
      });
      preferenceCandidates.set(preference.criterionId, candidatesForCriterion);
    }
  }

  const currentPreference = new Map();
  const preferenceConflictRefs = [];
  for (const [criterionId, items] of preferenceCandidates) {
    const bestRank = Math.min(...items.map(item => item.rank));
    const best = items.filter(item => item.rank === bestRank);
    if (best.length > 1) {
      preferenceConflictRefs.push(`preference-conflict:${criterionId.slice('criterion:'.length)}`);
    }
    currentPreference.set(criterionId, best[0]);
  }

  const declaredConflictRefs = [...record.robustAssessment.preferenceConflictRefs].sort();
  if (JSON.stringify(declaredConflictRefs) !== JSON.stringify(preferenceConflictRefs.sort())) {
    findings.push(
      issue('OPT-PREFERENCE-002', 'declared preference conflicts differ from current precedence'),
    );
  }

  const modelWinners = {};
  const objectiveIds = objectiveCriteria.map(item => item.id).sort();
  for (const model of record.compatibleModels) {
    const weights = Object.entries(model.weights);
    if (JSON.stringify(Object.keys(model.weights).sort()) !== JSON.stringify(objectiveIds)) {
      findings.push(
        issue('OPT-WEIGHT-004', `${model.id} must weight every and only optimization objective`),
      );
    }
    const sum = weights.reduce((total, [, weight]) => total + weight, 0);
    if (Math.abs(sum - 1) > 1e-9)
      findings.push(issue('OPT-WEIGHT-001', `${model.id} weights must sum to one`));
    for (const [criterionId, weight] of weights) {
      const criterion = criteria.get(criterionId);
      if (!criterion || criterion.kind !== 'optimization_objective') {
        findings.push(
          issue('OPT-WEIGHT-002', `${model.id} weights a protected or unknown criterion`),
        );
        continue;
      }
      const evidence = currentPreference.get(criterionId)?.item;
      if (!evidence || weight < evidence.importance[0] || weight > evidence.importance[1]) {
        findings.push(
          issue(
            'OPT-WEIGHT-003',
            `${model.id} is outside admitted preference importance for ${criterionId}`,
          ),
        );
      }
    }
    const utilities = computedEligible.map(candidateId => {
      const candidate = candidates.get(candidateId);
      const byCriterion = new Map(candidate.performance.map(item => [item.criterionId, item]));
      let utility = 0;
      for (const [criterionId, weight] of weights) {
        const utilityValue = byCriterion.get(criterionId)?.utilityValue;
        if (utilityValue === null || utilityValue === undefined) {
          findings.push(
            issue(
              'OPT-UTILITY-001',
              `${candidateId} lacks weighted performance for ${criterionId}`,
            ),
          );
          continue;
        }
        utility += weight * utilityValue;
      }
      return [candidateId, utility];
    });
    utilities.sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
    if (utilities.length) modelWinners[model.id] = utilities[0][0];
  }
  if (JSON.stringify(modelWinners) !== JSON.stringify(record.robustAssessment.modelWinners)) {
    findings.push(
      issue('OPT-ROBUST-001', 'declared model winners differ from recomputed utilities'),
    );
  }
  const winnerSet = new Set(Object.values(modelWinners));
  const possibleWinnerIds = [...winnerSet].sort();
  if (
    JSON.stringify([...record.robustAssessment.possibleWinnerIds].sort()) !==
    JSON.stringify(possibleWinnerIds)
  ) {
    findings.push(
      issue('OPT-ROBUST-004', 'possible winners must equal all compatible-model winners'),
    );
  }
  const rankReversalObserved = winnerSet.size > 1;
  if (record.robustAssessment.rankReversalObserved !== rankReversalObserved) {
    findings.push(
      issue('OPT-ROBUST-005', 'rank-reversal flag differs from compatible-model winners'),
    );
  }
  const evidenceAdequate = objectiveIds.every(criterionId => {
    const preference = currentPreference.get(criterionId)?.item;
    return (
      preference &&
      preference.evidenceStrength[0] >=
        record.preferencePolicy.minimumEvidenceStrengthForAutomaticWinner &&
      preference.importance[1] - preference.importance[0] <=
        record.preferencePolicy.maximumImportanceIntervalWidthForAutomaticWinner
    );
  });
  if (record.robustAssessment.preferenceEvidenceAdequate !== evidenceAdequate) {
    findings.push(
      issue('OPT-ROBUST-006', 'preference-evidence adequacy differs from declared policy'),
    );
  }
  const robustWinner =
    winnerSet.size === 1 && evidenceAdequate && preferenceConflictRefs.length === 0
      ? [...winnerSet][0]
      : null;
  if (record.robustAssessment.recommendedCandidateId !== robustWinner) {
    findings.push(
      issue('OPT-ROBUST-002', 'single recommendation is not stable across compatible models'),
    );
  }
  if (record.robustAssessment.necessaryWinner !== Boolean(robustWinner)) {
    findings.push(issue('OPT-ROBUST-003', 'necessary-winner flag does not match model stability'));
  }
  if (record.disposition === 'robust_recommendation' && !robustWinner) {
    findings.push(issue('OPT-DISPOSITION-001', 'robust recommendation requires one stable winner'));
  }
  if (!evidenceAdequate && record.disposition !== record.preferencePolicy.weakEvidenceDisposition) {
    findings.push(
      issue('OPT-DISPOSITION-002', 'weak preference evidence must use its declared disposition'),
    );
  }
  if (
    preferenceConflictRefs.length &&
    !['unstable', 'experiment_required', 'human_decision_required'].includes(record.disposition)
  ) {
    findings.push(
      issue('OPT-DISPOSITION-003', 'same-precedence preference conflict cannot auto-select'),
    );
  }

  const protectedCriterionIds = record.criteria
    .filter(item => ['hard_constraint', 'minimum_floor'].includes(item.kind))
    .map(item => item.id)
    .sort();
  if (!unique(record.dynamicCriteria.map(item => item.criterionId))) {
    findings.push(issue('OPT-DYNAMIC-002', 'dynamic criterion identities must be unique'));
  }
  for (const dynamic of record.dynamicCriteria) {
    const criterion = criteria.get(dynamic.criterionId);
    if (!criterion || criterion.kind !== dynamic.admittedKind) {
      findings.push(
        issue('OPT-DYNAMIC-001', `${dynamic.criterionId} is not an exact admitted extension`),
      );
    }
    if (
      dynamic.contextDigest !== record.context.digest ||
      Date.parse(dynamic.expiry) <= Date.parse(record.context.evaluatedAt)
    ) {
      findings.push(
        issue('OPT-DYNAMIC-003', `${dynamic.criterionId} has stale or mismatched context`),
      );
    }
    if (
      protectedCriterionIds.some(id => !dynamic.distinctFromCriterionRefs.includes(id)) ||
      dynamic.distinctFromCriterionRefs.includes(dynamic.criterionId)
    ) {
      findings.push(
        issue(
          'OPT-DYNAMIC-004',
          `${dynamic.criterionId} does not prove separation from protected criteria`,
        ),
      );
    }
  }
  for (const tradeoff of record.tradeoffPairs) {
    if (
      tradeoff.leftCriterionId === tradeoff.rightCriterionId ||
      !objectiveIds.includes(tradeoff.leftCriterionId) ||
      !objectiveIds.includes(tradeoff.rightCriterionId)
    ) {
      findings.push(
        issue('OPT-TRADEOFF-001', 'tradeoff pair must bind two distinct optimization objectives'),
      );
    }
  }
  if (record.experiment.claimStrength === 'attributable') {
    const edges = new Set(record.experiment.acceptedOutcomeJoin.edgeRefs);
    if (
      !record.experiment.acceptedOutcomeJoin.complete ||
      [...REQUIRED_JOIN_EDGES].some(edge => !edges.has(edge))
    ) {
      findings.push(
        issue('OPT-CAUSAL-001', 'attributable claim requires the complete accepted-outcome join'),
      );
    }
    if (!['controlled_experiment', 'matched_comparison'].includes(record.experiment.designClass)) {
      findings.push(
        issue(
          'OPT-CAUSAL-002',
          'historical, synthetic, before-after, or expert evidence cannot support an attributable claim',
        ),
      );
    }
  }
  const requiredSignals = new Set(['p50', 'p95', 'p99', 'max', 'oldest_pending', 'queue_depth']);
  const actualSignals = new Set(record.distributionEvidence.signalRefs);
  if (
    record.distributionEvidence.scope !== record.context.scope ||
    [...requiredSignals].some(signal => !actualSignals.has(signal))
  ) {
    findings.push(
      issue(
        'OPT-DISTRIBUTION-001',
        'distribution evidence must preserve context scope, denominator, tails, oldest pending, and queue depth',
      ),
    );
  }
  for (const composition of record.characteristicCompositions) {
    if (composition.criterionIds.some(id => !criteria.has(id))) {
      findings.push(
        issue('OPT-COMPOSITION-002', 'characteristic composition references unknown criteria'),
      );
    }
    if (composition.relation !== 'independent' && composition.endToEndEvidenceRefs.length < 2) {
      findings.push(
        issue(
          'OPT-COMPOSITION-001',
          'emergent or interfering relation requires end-to-end evidence',
        ),
      );
    }
  }
  return {
    valid: findings.length === 0,
    findings,
    recomputed: {
      paretoCandidateIds,
      modelWinners,
      possibleWinnerIds,
      preferenceConflictRefs,
      preferenceEvidenceAdequate: evidenceAdequate,
      robustWinner,
    },
  };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validate(JSON.parse(fs.readFileSync(args.input, 'utf8')));
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { validate };

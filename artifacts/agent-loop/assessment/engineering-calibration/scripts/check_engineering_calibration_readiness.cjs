#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-calibration-readiness.schema.json'),
    'utf8',
  ),
);

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function validate(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('CALIBRATION-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const operation = record.operationState;
  const remainingSet = new Set(operation.remainingWorkRefs);
  const incorrectlyPromoted = [
    ...operation.dormantSuccessorRefs,
    ...operation.dormantWakeConditionRefs,
    ...operation.excludedScopeRefs,
  ].filter(ref => remainingSet.has(ref));
  if (incorrectlyPromoted.length) {
    findings.push(
      issue(
        'CALIBRATION-OPERATION-001',
        'dormant successors, dormant wake conditions, and excluded scope cannot be reported as remaining work',
      ),
    );
  }
  if (
    operation.selectedSuccessor === 'none' &&
    (record.status !== 'implementation_complete' ||
      operation.remainingWorkRefs.length ||
      operation.blockedSelectedWakeConditionRefs.length)
  ) {
    findings.push(
      issue(
        'CALIBRATION-OPERATION-002',
        'no selected successor requires implementation-complete status with no remaining or blocked-selected work',
      ),
    );
  }
  const declaredSuccessorIds = record.successorOptions.map(option => option.id);
  if (
    operation.selectedSuccessor === 'none' &&
    (operation.dormantSuccessorRefs.length !== declaredSuccessorIds.length ||
      declaredSuccessorIds.some(id => !operation.dormantSuccessorRefs.includes(id)))
  ) {
    findings.push(
      issue(
        'CALIBRATION-OPERATION-005',
        'no selected successor requires every declared successor option to remain dormant',
      ),
    );
  }
  if (
    operation.selectedSuccessor !== 'none' &&
    operation.remainingWorkRefs.length === 0 &&
    operation.blockedSelectedWakeConditionRefs.length === 0
  ) {
    findings.push(
      issue(
        'CALIBRATION-OPERATION-003',
        'a selected successor requires exact remaining work or a blocked-selected wake condition',
      ),
    );
  }
  if (
    !['implementation_complete'].includes(record.status) &&
    operation.selectedSuccessor !== 'independent_review'
  ) {
    findings.push(
      issue(
        'CALIBRATION-OPERATION-004',
        'freeze and review states require an explicitly selected independent-review successor',
      ),
    );
  }

  const identityCollections = [
    record.calibrationPlanes,
    record.operationalMeasures,
    record.successorOptions,
  ];
  if (identityCollections.some(items => duplicates(items.map(item => item.id)).length)) {
    findings.push(
      issue('CALIBRATION-IDENTITY-001', 'plane, measure, and successor identities must be unique'),
    );
  }

  const planeIdentity = plane =>
    [plane.domain, plane.evidenceClass, plane.scopeRef, plane.cohortDefinitionRef || 'none'].join(
      '|',
    );
  if (duplicates(record.calibrationPlanes.map(planeIdentity)).length) {
    findings.push(
      issue(
        'CALIBRATION-IDENTITY-002',
        'a domain, evidence class, scope, and cohort identify at most one current plane',
      ),
    );
  }

  const requiredLayers = [
    'hitl|deterministic_fixture',
    'optimization|deterministic_fixture',
    'gate|deterministic_fixture',
    'architecture_composition|repository_fitness',
    'hitl|representative_cohort',
    'optimization|representative_cohort',
    'gate|representative_cohort',
    'architecture_composition|independent_review',
  ];
  const actualLayers = new Set(
    record.calibrationPlanes.map(plane => `${plane.domain}|${plane.evidenceClass}`),
  );
  const missingLayers = requiredLayers.filter(layer => !actualLayers.has(layer));
  if (missingLayers.length) {
    findings.push(
      issue(
        'CALIBRATION-COVERAGE-001',
        `readiness must preserve baseline, representative, and independent layers: missing ${missingLayers.join(', ')}`,
      ),
    );
  }

  const representativePlan = record.representativeCalibrationPlan;
  const representativePlanes = record.calibrationPlanes.filter(
    plane => plane.evidenceClass === 'representative_cohort',
  );
  const planeCohortRefs = representativePlanes.map(plane => plane.cohortDefinitionRef);
  const planeMeasurementRefs = representativePlanes.map(plane => plane.measurementContractRef);
  const sameSet = (left, right) =>
    left.length === right.length && left.every(value => right.includes(value));
  if (
    !sameSet(planeCohortRefs, representativePlan.cohortDefinitionRefs) ||
    !sameSet(planeMeasurementRefs, representativePlan.measurementContractRefs)
  ) {
    findings.push(
      issue(
        'CALIBRATION-REPRESENTATIVE-PLAN-001',
        'representative readiness layers must bind all and only companion-plan cohort and measurement definitions',
      ),
    );
  }
  if (
    representativePlan.scenarioCatalogRef !== `${representativePlan.planRef}#scenarios` ||
    !sameSet(
      record.operationalMeasures.map(measure => measure.id),
      representativePlan.measureIds,
    )
  ) {
    findings.push(
      issue(
        'CALIBRATION-REPRESENTATIVE-PLAN-002',
        'scenario catalog and operational measures must resolve through the exact companion plan',
      ),
    );
  }
  const plannedMeasurementRefs = new Set(representativePlan.measurementContractRefs);
  const operationalMeasurementRefs = new Set(
    record.operationalMeasures.map(measure => measure.measurementContractRef),
  );
  if (
    record.operationalMeasures.some(
      measure => !plannedMeasurementRefs.has(measure.measurementContractRef),
    ) ||
    [...plannedMeasurementRefs].some(ref => !operationalMeasurementRefs.has(ref))
  ) {
    findings.push(
      issue(
        'CALIBRATION-REPRESENTATIVE-PLAN-003',
        'every operational measure must resolve through one declared companion-plan measurement contract, and every declared contract must be used',
      ),
    );
  }

  for (const plane of record.calibrationPlanes) {
    if (plane.evidenceClass !== 'representative_cohort' && plane.representative) {
      findings.push(
        issue(
          'CALIBRATION-EVIDENCE-001',
          `${plane.id} cannot present non-cohort evidence as representative`,
        ),
      );
    }
    if (
      plane.evidenceClass === 'representative_cohort' &&
      (!plane.representative || !plane.cohortDefinitionRef || !plane.measurementContractRef)
    ) {
      findings.push(
        issue(
          'CALIBRATION-EVIDENCE-002',
          `${plane.id} representative evidence requires its cohort and measurement contract`,
        ),
      );
    }
    if (
      plane.evidenceClass !== 'representative_cohort' &&
      (plane.cohortDefinitionRef || plane.measurementContractRef)
    ) {
      findings.push(
        issue(
          'CALIBRATION-EVIDENCE-005',
          `${plane.id} cannot attach cohort measurement identity to a non-representative layer`,
        ),
      );
    }
    if (['pass', 'fail'].includes(plane.result) && plane.evidenceRefs.length === 0) {
      findings.push(
        issue('CALIBRATION-EVIDENCE-003', `${plane.id} result requires evidence references`),
      );
    }
    if (
      ['unavailable', 'not_started'].includes(plane.result) &&
      (plane.evidenceRefs.length > 0 || plane.limitationRefs.length === 0)
    ) {
      findings.push(
        issue(
          'CALIBRATION-EVIDENCE-004',
          `${plane.id} unavailable evidence must remain absent and carry an explicit limitation`,
        ),
      );
    }
  }

  for (const measure of record.operationalMeasures) {
    const observedBindings = [
      measure.populationRef,
      measure.windowRef,
      measure.denominatorRef,
      measure.coverageRef,
      measure.evidenceRef,
      measure.evidenceDigest,
    ];
    if (measure.status === 'observed' && observedBindings.some(value => !value)) {
      findings.push(
        issue(
          'CALIBRATION-MEASURE-001',
          `${measure.id} observed status requires population, window, denominator, coverage, and digest-bound evidence`,
        ),
      );
    }
    if (measure.status !== 'observed' && observedBindings.some(Boolean)) {
      findings.push(
        issue(
          'CALIBRATION-MEASURE-002',
          `${measure.id} cannot attach observed population or evidence to an unavailable or inapplicable measure`,
        ),
      );
    }
    if (measure.status !== 'observed' && measure.limitationRefs.length === 0) {
      findings.push(
        issue(
          'CALIBRATION-MEASURE-003',
          `${measure.id} unavailable or inapplicable status requires an explicit limitation`,
        ),
      );
    }
  }

  const freezeValues = [
    record.candidate.candidateDigest,
    record.candidate.changedPathManifestDigest,
    record.candidate.validationManifestDigest,
    record.candidate.policyAndCriteriaDigest,
    record.candidate.ownershipSettlementDigest,
    record.candidate.privacyReviewDigest,
    record.candidate.externalEffectStateDigest,
    record.candidate.freezeReceiptRef,
    record.candidate.freezeReceiptDigest,
  ];
  const hasCompleteFreeze = freezeValues.every(Boolean);
  const hasPartialFreeze = freezeValues.some(Boolean) && !hasCompleteFreeze;
  if (hasPartialFreeze) {
    findings.push(
      issue(
        'CALIBRATION-FREEZE-001',
        'candidate, paths, validation, policy/criteria, ownership, privacy, external-effect state, and freeze receipt must become exact together',
      ),
    );
  }
  const nonFrozenStatuses = new Set(['implementation_complete', 'preparing_freeze']);
  if (
    (nonFrozenStatuses.has(record.status) && freezeValues.some(Boolean)) ||
    (!nonFrozenStatuses.has(record.status) && !hasCompleteFreeze)
  ) {
    findings.push(
      issue(
        'CALIBRATION-FREEZE-002',
        'review readiness requires one complete external freeze; implementation-complete and preparing states require none',
      ),
    );
  }

  const review = record.review;
  const terminalReviewStates = new Set([
    'accepted',
    'accepted_with_limitations',
    'rejected',
    'blocked',
  ]);
  if (
    (record.status === 'implementation_complete' ||
      record.status === 'preparing_freeze' ||
      record.status === 'ready_for_independent_review') &&
    review.status !== 'not_started'
  ) {
    findings.push(
      issue('CALIBRATION-REVIEW-001', 'review cannot start before an exact ready candidate exists'),
    );
  }
  if (record.status === 'under_independent_review' && review.status !== 'eligible') {
    findings.push(
      issue('CALIBRATION-REVIEW-002', 'active independent review requires eligible status'),
    );
  }
  if (record.status === 'reviewed' && !terminalReviewStates.has(review.status)) {
    findings.push(
      issue('CALIBRATION-REVIEW-003', 'reviewed status requires a terminal independent verdict'),
    );
  }
  if (review.status === 'not_started') {
    if (
      review.candidateDigest ||
      review.reviewInputRef ||
      review.reviewInputDigest ||
      review.criteriaDigest ||
      review.reviewerEligibilityRef ||
      review.reviewerEligibilityDigest ||
      review.reviewerIndependenceEvidenceRef ||
      review.reviewerIndependenceEvidenceDigest ||
      review.reviewerAdmission ||
      review.independentFromWriter ||
      review.startedAt ||
      review.completedAt ||
      review.verdictRef ||
      review.verdictDigest ||
      review.findingRefs.length ||
      review.mandatoryFindingRefs.length ||
      review.unresolvedMandatoryFindingRefs.length
    ) {
      findings.push(
        issue(
          'CALIBRATION-REVIEW-004',
          'not-started review cannot claim reviewer, finding, verdict, or independence evidence',
        ),
      );
    }
  } else if (
    !hasCompleteFreeze ||
    review.candidateDigest !== record.candidate.candidateDigest ||
    !review.reviewInputRef ||
    review.reviewInputDigest !== record.candidate.freezeReceiptDigest ||
    review.criteriaDigest !== record.candidate.policyAndCriteriaDigest ||
    !review.reviewerEligibilityRef ||
    !review.reviewerEligibilityDigest ||
    !review.reviewerIndependenceEvidenceRef ||
    !review.reviewerIndependenceEvidenceDigest ||
    !review.reviewerAdmission ||
    !review.independentFromWriter ||
    !review.startedAt
  ) {
    findings.push(
      issue(
        'CALIBRATION-REVIEW-005',
        'review requires an eligible independent reviewer bound to the exact frozen candidate',
      ),
    );
  }
  if (review.status !== 'not_started' && review.reviewerAdmission) {
    const admission = review.reviewerAdmission;
    if (
      admission.status !== 'eligible' ||
      admission.subjectDigest !== review.candidateDigest ||
      admission.eligibilityRef !== review.reviewerEligibilityRef ||
      admission.eligibilityDigest !== review.reviewerEligibilityDigest ||
      admission.independenceEvidenceRef !== review.reviewerIndependenceEvidenceRef ||
      admission.independenceEvidenceDigest !== review.reviewerIndependenceEvidenceDigest ||
      admission.reviewerRef === admission.writerRef ||
      admission.reviewerRef === admission.issuerRef ||
      !review.startedAt ||
      Date.parse(review.startedAt) < Date.parse(admission.validFrom) ||
      Date.parse(review.startedAt) > Date.parse(admission.expiresAt)
    ) {
      findings.push(
        issue(
          'CALIBRATION-REVIEW-011',
          'reviewer admission must resolve exact competence, relationship, independence, assignment, correlation and freshness evidence',
        ),
      );
    }
  }
  if (
    terminalReviewStates.has(review.status) &&
    (!review.verdictRef || !review.verdictDigest || !review.completedAt)
  ) {
    findings.push(
      issue(
        'CALIBRATION-REVIEW-006',
        'terminal independent review requires a completed, digest-bound exact verdict',
      ),
    );
  }
  if (
    review.completedAt &&
    (!review.startedAt || Date.parse(review.completedAt) < Date.parse(review.startedAt))
  ) {
    findings.push(issue('CALIBRATION-REVIEW-010', 'review completion cannot precede review start'));
  }
  if (review.mandatoryFindingRefs.some(ref => !review.findingRefs.includes(ref))) {
    findings.push(
      issue('CALIBRATION-REVIEW-007', 'mandatory findings must be part of the review finding set'),
    );
  }
  if (
    review.unresolvedMandatoryFindingRefs.some(ref => !review.mandatoryFindingRefs.includes(ref))
  ) {
    findings.push(
      issue('CALIBRATION-REVIEW-008', 'unresolved findings must be declared mandatory findings'),
    );
  }
  if (
    ['accepted', 'accepted_with_limitations'].includes(review.status) &&
    review.unresolvedMandatoryFindingRefs.length
  ) {
    findings.push(
      issue(
        'CALIBRATION-REVIEW-009',
        'source candidate acceptance cannot retain unresolved mandatory findings',
      ),
    );
  }

  const independentPlane = record.calibrationPlanes.find(
    plane =>
      plane.domain === 'architecture_composition' && plane.evidenceClass === 'independent_review',
  );
  const expectedIndependentResult = {
    not_started: 'not_started',
    eligible: 'not_started',
    accepted: 'pass',
    accepted_with_limitations: 'pass',
    rejected: 'fail',
    blocked: 'unavailable',
  }[review.status];
  if (independentPlane && independentPlane.result !== expectedIndependentResult) {
    findings.push(
      issue(
        'CALIBRATION-REVIEW-011',
        'the independent-review evidence layer must follow the exact review state without inventing a verdict',
      ),
    );
  }

  const expectedSourceDisposition = {
    implementation_complete: 'implementation_complete',
    preparing_freeze: 'pending_freeze',
    ready_for_independent_review: 'pending_independent_review',
    under_independent_review: 'pending_independent_review',
    reviewed: {
      accepted: 'accepted',
      accepted_with_limitations: 'accepted_with_limitations',
      rejected: 'rejected',
      blocked: 'blocked',
    }[review.status],
  }[record.status];
  if (record.dispositions.reportOnlySourceCandidate !== expectedSourceDisposition) {
    findings.push(
      issue(
        'CALIBRATION-DISPOSITION-001',
        'report-only source disposition must follow the exact freeze and independent review state',
      ),
    );
  }

  const assuranceRefs = Object.values(record.assuranceOwnerRefs);
  if (duplicates(assuranceRefs).length) {
    findings.push(
      issue(
        'CALIBRATION-OWNER-001',
        'rubric, reviewer competence, authority transition, and control transition owners stay distinct',
      ),
    );
  }

  return { valid: findings.length === 0, findings };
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

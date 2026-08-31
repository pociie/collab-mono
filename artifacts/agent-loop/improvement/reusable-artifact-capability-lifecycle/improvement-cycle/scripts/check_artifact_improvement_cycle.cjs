#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(
  PACKAGE_ROOT,
  'vocabularies/artifact-improvement-rubric-policy.json',
);
const CATALOG_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-improvement-rubric-policy.json';

const ROOT_KEYS = [
  'kind',
  'schemaVersion',
  'status',
  'authorityEffect',
  'cycleId',
  'parentCycleRef',
  'objectiveBinding',
  'baseline',
  'trigger',
  'operationCandidate',
  'rubric',
  'separation',
  'validationPlan',
  'decision',
  'nextCycle',
  'limitations',
];

const SHAPES = {
  objectiveBinding: ['objectiveRef', 'objectiveRevision', 'acceptedOutcomeRef'],
  baseline: [
    'snapshotRef',
    'snapshotDigest',
    'artifacts',
    'consumerInventoryRef',
    'dependencyGraphRef',
    'workloadRef',
  ],
  artifact: ['artifactRef', 'revision', 'digest', 'componentClass', 'ownerRef'],
  trigger: ['kind', 'observationRefs'],
  operationCandidate: [
    'operation',
    'candidateFingerprint',
    'targetArtifacts',
    'proposedArtifacts',
    'discoveryDisposition',
    'reasonRef',
  ],
  rubric: [
    'catalogRef',
    'catalogDigest',
    'operationProfile',
    'assessments',
    'eligible',
    'paretoComparisonRef',
  ],
  assessment: ['criterionId', 'kind', 'anchor', 'evidenceRefs', 'limitations'],
  separation: [
    'candidateAuthorRef',
    'deterministicValidatorRef',
    'independentValidatorRef',
    'decisionOwnerRef',
    'effectOwnerRef',
    'evaluationFrozenBeforeCandidate',
    'selfValidationProhibited',
    'frozenEvaluationRefs',
  ],
  refDigest: ['ref', 'digest'],
  validationPlan: [
    'sandboxRef',
    'deterministicValidationRefs',
    'independentValidationRefs',
    'migrationPlanRef',
    'rollbackPlanRef',
    'consumerMapRefs',
    'responsibilityCoverageRef',
    'stopConditions',
  ],
  decision: [
    'disposition',
    'decisionEvidenceRefs',
    'automaticPromotion',
    'sourceMutation',
    'removalExecuted',
  ],
  nextCycle: ['parentOutcomeRef', 'outcomeObservationRequired', 'reassessmentTriggers'],
};

const DIGEST_PATTERN = /^sha256:[0-9a-f]{64}$/;
const PASSING_ANCHORS = new Set(['supported', 'independently_verified']);
const PROHIBITED_AGGREGATES = /(^|_)(score|weight|rating|average|total)(_|$)/i;
const PROHIBITED_SENSITIVE_KEYS =
  /(^|_)(prompt|transcript|private_reasoning|credential|secret|runtime_handle)(_|$)/i;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function add(errors, pathRef, message) {
  errors.push(`${pathRef}: ${message}`);
}

function closedObject(value, expectedKeys, pathRef, errors) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    add(errors, pathRef, 'must be an object');
    return false;
  }
  const actual = Object.keys(value);
  for (const key of expectedKeys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      add(errors, pathRef, `missing required key ${key}`);
    }
  }
  for (const key of actual) {
    if (!expectedKeys.includes(key)) {
      add(errors, pathRef, `unknown key ${key}`);
    }
  }
  return true;
}

function scanProhibitedKeys(value, pathRef, errors) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanProhibitedKeys(item, `${pathRef}[${index}]`, errors));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (PROHIBITED_AGGREGATES.test(key)) {
      add(
        errors,
        `${pathRef}.${key}`,
        'aggregate score/weight/rating/average/total fields are prohibited',
      );
    }
    if (PROHIBITED_SENSITIVE_KEYS.test(key)) {
      add(
        errors,
        `${pathRef}.${key}`,
        'sensitive prompt/transcript/reasoning/credential/runtime fields are prohibited',
      );
    }
    scanProhibitedKeys(child, `${pathRef}.${key}`, errors);
  }
}

function uniqueStrings(values, pathRef, errors, minimum = 0) {
  if (!Array.isArray(values)) {
    add(errors, pathRef, 'must be an array');
    return [];
  }
  if (values.length < minimum) add(errors, pathRef, `must contain at least ${minimum} item(s)`);
  values.forEach((value, index) => {
    if (!isNonEmptyString(value)) add(errors, `${pathRef}[${index}]`, 'must be a non-empty string');
  });
  if (new Set(values).size !== values.length) add(errors, pathRef, 'must contain unique values');
  return values;
}

function validateRecord(record, options = {}) {
  const catalogPath = options.catalogPath || CATALOG_PATH;
  const catalog = options.catalog || readJson(catalogPath);
  const errors = [];

  if (!closedObject(record, ROOT_KEYS, '$', errors)) return errors;
  scanProhibitedKeys(record, '$', errors);

  if (record.kind !== 'artifact-improvement-cycle/v1')
    add(errors, '$.kind', 'must equal artifact-improvement-cycle/v1');
  if (record.schemaVersion !== 1) add(errors, '$.schemaVersion', 'must equal 1');
  if (record.status !== 'report_only_candidate')
    add(errors, '$.status', 'must equal report_only_candidate');
  if (record.authorityEffect !== 'none') add(errors, '$.authorityEffect', 'must equal none');
  if (!isNonEmptyString(record.cycleId)) add(errors, '$.cycleId', 'must be a non-empty string');

  closedObject(record.objectiveBinding, SHAPES.objectiveBinding, '$.objectiveBinding', errors);
  closedObject(record.baseline, SHAPES.baseline, '$.baseline', errors);
  closedObject(record.trigger, SHAPES.trigger, '$.trigger', errors);
  closedObject(
    record.operationCandidate,
    SHAPES.operationCandidate,
    '$.operationCandidate',
    errors,
  );
  closedObject(record.rubric, SHAPES.rubric, '$.rubric', errors);
  closedObject(record.separation, SHAPES.separation, '$.separation', errors);
  closedObject(record.validationPlan, SHAPES.validationPlan, '$.validationPlan', errors);
  closedObject(record.decision, SHAPES.decision, '$.decision', errors);
  closedObject(record.nextCycle, SHAPES.nextCycle, '$.nextCycle', errors);

  if (!record.baseline || !DIGEST_PATTERN.test(record.baseline.snapshotDigest || '')) {
    add(errors, '$.baseline.snapshotDigest', 'must be a sha256 digest');
  }
  const baselineArtifacts = Array.isArray(record.baseline && record.baseline.artifacts)
    ? record.baseline.artifacts
    : [];
  if (baselineArtifacts.length === 0)
    add(errors, '$.baseline.artifacts', 'must contain at least one artifact');
  const baselineRefs = [];
  baselineArtifacts.forEach((artifact, index) => {
    closedObject(artifact, SHAPES.artifact, `$.baseline.artifacts[${index}]`, errors);
    if (!isNonEmptyString(artifact.artifactRef))
      add(errors, `$.baseline.artifacts[${index}].artifactRef`, 'must be non-empty');
    if (!DIGEST_PATTERN.test(artifact.digest || ''))
      add(errors, `$.baseline.artifacts[${index}].digest`, 'must be a sha256 digest');
    baselineRefs.push(artifact.artifactRef);
  });
  if (new Set(baselineRefs).size !== baselineRefs.length)
    add(errors, '$.baseline.artifacts', 'artifactRef values must be unique');

  uniqueStrings(
    record.trigger && record.trigger.observationRefs,
    '$.trigger.observationRefs',
    errors,
    1,
  );
  const operation = record.operationCandidate && record.operationCandidate.operation;
  const profile = catalog.operations && catalog.operations[operation];
  if (!profile) add(errors, '$.operationCandidate.operation', 'must select a catalog operation');
  if (record.rubric && record.rubric.operationProfile !== operation) {
    add(errors, '$.rubric.operationProfile', 'must equal operationCandidate.operation');
  }
  if (
    !DIGEST_PATTERN.test(
      (record.operationCandidate && record.operationCandidate.candidateFingerprint) || '',
    )
  ) {
    add(errors, '$.operationCandidate.candidateFingerprint', 'must be a sha256 digest');
  }

  const targets = uniqueStrings(
    record.operationCandidate && record.operationCandidate.targetArtifacts,
    '$.operationCandidate.targetArtifacts',
    errors,
  );
  const proposed = uniqueStrings(
    record.operationCandidate && record.operationCandidate.proposedArtifacts,
    '$.operationCandidate.proposedArtifacts',
    errors,
  );
  if (profile) {
    if (targets.length < profile.minimumTargets || targets.length > profile.maximumTargets) {
      add(
        errors,
        '$.operationCandidate.targetArtifacts',
        `cardinality must be ${profile.minimumTargets}..${profile.maximumTargets} for ${operation}`,
      );
    }
    if (proposed.length < profile.minimumProposed || proposed.length > profile.maximumProposed) {
      add(
        errors,
        '$.operationCandidate.proposedArtifacts',
        `cardinality must be ${profile.minimumProposed}..${profile.maximumProposed} for ${operation}`,
      );
    }
    if (record.operationCandidate.discoveryDisposition !== profile.requiredDiscoveryDisposition) {
      add(
        errors,
        '$.operationCandidate.discoveryDisposition',
        `must equal ${profile.requiredDiscoveryDisposition} for ${operation}`,
      );
    }
  }
  if (operation !== 'create') {
    targets.forEach(target => {
      if (!baselineRefs.includes(target))
        add(
          errors,
          '$.operationCandidate.targetArtifacts',
          `${target} is not in baseline artifacts`,
        );
    });
  }
  proposed.forEach(candidate => {
    if (targets.includes(candidate))
      add(
        errors,
        '$.operationCandidate.proposedArtifacts',
        'proposed identity must be distinct from target identity',
      );
  });

  if (record.rubric && record.rubric.catalogRef !== CATALOG_REF) {
    add(errors, '$.rubric.catalogRef', `must equal ${CATALOG_REF}`);
  }
  const expectedCatalogDigest = sha256File(catalogPath);
  if (!record.rubric || record.rubric.catalogDigest !== expectedCatalogDigest) {
    add(
      errors,
      '$.rubric.catalogDigest',
      `must equal current catalog digest ${expectedCatalogDigest}`,
    );
  }

  const requiredCriteria = [
    ...(catalog.commonCriteria || []),
    ...((profile && profile.criteria) || []),
  ];
  const assessmentRows = Array.isArray(record.rubric && record.rubric.assessments)
    ? record.rubric.assessments
    : [];
  const assessmentMap = new Map();
  assessmentRows.forEach((assessment, index) => {
    closedObject(assessment, SHAPES.assessment, `$.rubric.assessments[${index}]`, errors);
    if (assessmentMap.has(assessment.criterionId)) {
      add(errors, `$.rubric.assessments[${index}].criterionId`, 'criterionId must be unique');
    }
    assessmentMap.set(assessment.criterionId, assessment);
    if (!catalog.anchors.includes(assessment.anchor))
      add(errors, `$.rubric.assessments[${index}].anchor`, 'unknown anchor');
    uniqueStrings(assessment.evidenceRefs, `$.rubric.assessments[${index}].evidenceRefs`, errors);
    uniqueStrings(assessment.limitations, `$.rubric.assessments[${index}].limitations`, errors);
    if (PASSING_ANCHORS.has(assessment.anchor) && assessment.evidenceRefs.length === 0) {
      add(
        errors,
        `$.rubric.assessments[${index}].evidenceRefs`,
        'passing anchor requires evidence',
      );
    }
  });

  let derivedEligible = requiredCriteria.length > 0;
  for (const criterion of requiredCriteria) {
    const assessment = assessmentMap.get(criterion.id);
    if (!assessment) {
      add(errors, '$.rubric.assessments', `missing required criterion ${criterion.id}`);
      derivedEligible = false;
      continue;
    }
    if (assessment.kind !== criterion.kind) {
      add(errors, `$.rubric.assessments.${criterion.id}`, `kind must equal ${criterion.kind}`);
      derivedEligible = false;
    }
    const passes =
      criterion.minimumAnchor === 'independently_verified'
        ? assessment.anchor === 'independently_verified'
        : PASSING_ANCHORS.has(assessment.anchor);
    if (!passes) derivedEligible = false;
  }
  const allowedIds = new Set([
    ...requiredCriteria.map(criterion => criterion.id),
    ...(catalog.comparativeCriteria || []),
    ...(catalog.observationalCriteria || []),
  ]);
  for (const assessment of assessmentRows) {
    if (!allowedIds.has(assessment.criterionId)) {
      add(
        errors,
        '$.rubric.assessments',
        `criterion ${assessment.criterionId} is not admitted for ${operation}`,
      );
    }
  }
  if (record.rubric && record.rubric.eligible !== derivedEligible) {
    add(errors, '$.rubric.eligible', `must equal derived eligibility ${derivedEligible}`);
  }

  const separation = record.separation || {};
  const roles = [
    separation.candidateAuthorRef,
    separation.deterministicValidatorRef,
    separation.independentValidatorRef,
    separation.decisionOwnerRef,
    separation.effectOwnerRef,
  ];
  if (roles.some(role => !isNonEmptyString(role)) || new Set(roles).size !== roles.length) {
    add(
      errors,
      '$.separation',
      'candidate, validators, decision owner, and effect owner must be distinct non-empty identities',
    );
  }
  if (separation.evaluationFrozenBeforeCandidate !== true)
    add(errors, '$.separation.evaluationFrozenBeforeCandidate', 'must equal true');
  if (separation.selfValidationProhibited !== true)
    add(errors, '$.separation.selfValidationProhibited', 'must equal true');
  const frozenRefs = Array.isArray(separation.frozenEvaluationRefs)
    ? separation.frozenEvaluationRefs
    : [];
  if (frozenRefs.length < 4)
    add(
      errors,
      '$.separation.frozenEvaluationRefs',
      'must bind baseline, rubric, evaluator, and workload',
    );
  const frozenNames = [];
  frozenRefs.forEach((item, index) => {
    closedObject(item, SHAPES.refDigest, `$.separation.frozenEvaluationRefs[${index}]`, errors);
    if (!DIGEST_PATTERN.test(item.digest || ''))
      add(errors, `$.separation.frozenEvaluationRefs[${index}].digest`, 'must be a sha256 digest');
    frozenNames.push(item.ref);
  });
  if (new Set(frozenNames).size !== frozenNames.length)
    add(errors, '$.separation.frozenEvaluationRefs', 'refs must be unique');

  const validation = record.validationPlan || {};
  uniqueStrings(
    validation.deterministicValidationRefs,
    '$.validationPlan.deterministicValidationRefs',
    errors,
    1,
  );
  uniqueStrings(
    validation.independentValidationRefs,
    '$.validationPlan.independentValidationRefs',
    errors,
    1,
  );
  const consumerMaps = uniqueStrings(
    validation.consumerMapRefs,
    '$.validationPlan.consumerMapRefs',
    errors,
  );
  uniqueStrings(validation.stopConditions, '$.validationPlan.stopConditions', errors, 1);
  if (
    ['split', 'merge', 'retire', 'remove'].includes(operation) &&
    !isNonEmptyString(validation.migrationPlanRef)
  ) {
    add(errors, '$.validationPlan.migrationPlanRef', `is required for ${operation}`);
  }
  if (['split', 'merge'].includes(operation)) {
    if (consumerMaps.length === 0)
      add(errors, '$.validationPlan.consumerMapRefs', `is required for ${operation}`);
    if (!isNonEmptyString(validation.responsibilityCoverageRef))
      add(errors, '$.validationPlan.responsibilityCoverageRef', `is required for ${operation}`);
  }
  if (!isNonEmptyString(validation.rollbackPlanRef))
    add(errors, '$.validationPlan.rollbackPlanRef', 'must be non-empty');

  const decision = record.decision || {};
  if (decision.automaticPromotion !== false)
    add(errors, '$.decision.automaticPromotion', 'must equal false');
  if (decision.sourceMutation !== false)
    add(errors, '$.decision.sourceMutation', 'must equal false');
  if (decision.removalExecuted !== false)
    add(errors, '$.decision.removalExecuted', 'must equal false');
  uniqueStrings(decision.decisionEvidenceRefs, '$.decision.decisionEvidenceRefs', errors, 1);
  if (derivedEligible && decision.disposition !== 'recommend') {
    add(errors, '$.decision.disposition', 'eligible candidate must use recommend');
  }
  if (!derivedEligible && !['reject', 'require_context'].includes(decision.disposition)) {
    add(
      errors,
      '$.decision.disposition',
      'ineligible candidate must use reject or require_context',
    );
  }

  const parentCycle = record.parentCycleRef;
  const parentOutcome = record.nextCycle && record.nextCycle.parentOutcomeRef;
  if ((parentCycle === null) !== (parentOutcome === null)) {
    add(
      errors,
      '$.nextCycle.parentOutcomeRef',
      'parent cycle and observed parent outcome must both be present or both be null',
    );
  }
  if (record.nextCycle && record.nextCycle.outcomeObservationRequired !== true) {
    add(errors, '$.nextCycle.outcomeObservationRequired', 'must equal true');
  }
  uniqueStrings(
    record.nextCycle && record.nextCycle.reassessmentTriggers,
    '$.nextCycle.reassessmentTriggers',
    errors,
    1,
  );
  uniqueStrings(record.limitations, '$.limitations', errors, 1);

  return errors;
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--catalog') args.catalog = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const inputPath = path.resolve(args.input);
    const catalogPath = args.catalog ? path.resolve(args.catalog) : CATALOG_PATH;
    const record = readJson(inputPath);
    const errors = validateRecord(record, { catalogPath });
    const report = {
      kind: 'artifact-improvement-cycle-check/v1',
      valid: errors.length === 0,
      input: path.relative(process.cwd(), inputPath),
      catalog: path.relative(process.cwd(), catalogPath),
      operation: record.operationCandidate && record.operationCandidate.operation,
      status: record.status,
      authorityEffect: record.authorityEffect,
      errors,
    };
    process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { CATALOG_PATH, validateRecord };

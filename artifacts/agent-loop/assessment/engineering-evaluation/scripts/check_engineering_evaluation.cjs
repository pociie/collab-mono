#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const PATHS = {
  catalog: path.join(PACKAGE_ROOT, 'vocabularies/evaluation-method-policy.json'),
  metricCatalog: path.join(PACKAGE_ROOT, 'vocabularies/evaluation-metric-policy.json'),
  rsiCatalog: path.join(
    PACKAGE_ROOT,
    '../../improvement/engineering-optimization/artifact-rsi-evaluation/vocabularies/artifact-rsi-evaluation-policy.json',
  ),
  profileSchema: path.join(PACKAGE_ROOT, 'schemas/engineering-evaluation-profile.schema.json'),
  planSchema: path.join(PACKAGE_ROOT, 'schemas/engineering-evaluation-plan.schema.json'),
  reportSchema: path.join(PACKAGE_ROOT, 'schemas/engineering-evaluation-report.schema.json'),
  calibrationSchema: path.join(
    PACKAGE_ROOT,
    'schemas/engineering-evaluation-calibration.schema.json',
  ),
  workProfile: path.join(PACKAGE_ROOT, 'profiles/work-evaluation.profile.json'),
  artifactProfile: path.join(PACKAGE_ROOT, 'profiles/reusable-artifact-evaluation.profile.json'),
  loopArchitectureProfile: path.join(
    PACKAGE_ROOT,
    'profiles/loop-architecture-realizability.profile.json',
  ),
  workPlan: path.join(PACKAGE_ROOT, 'examples/work-evaluation.plan.example.json'),
  workReport: path.join(PACKAGE_ROOT, 'examples/work-evaluation.report.example.json'),
  artifactPlan: path.join(PACKAGE_ROOT, 'examples/reusable-artifact-evaluation.plan.example.json'),
  artifactReport: path.join(
    PACKAGE_ROOT,
    'examples/reusable-artifact-evaluation.report.example.json',
  ),
  loopArchitecturePlan: path.join(
    PACKAGE_ROOT,
    'examples/loop-architecture-realizability.plan.example.json',
  ),
  loopArchitectureReport: path.join(
    PACKAGE_ROOT,
    'examples/loop-architecture-realizability.report.example.json',
  ),
  calibration: path.join(PACKAGE_ROOT, 'examples/engineering-evaluation-calibration.example.json'),
};

const EVIDENCE_RANK = Object.freeze({ E0: 0, E1: 1, E2: 2, E3: 3, E4: 4, E5: 5 });
const CLAIM_RANK = Object.freeze({
  none: 0,
  descriptive: 1,
  associative: 2,
  comparative: 3,
  causal: 4,
});
const COMPLETE_STATES = new Set(['supported', 'independently_verified']);
const PROHIBITED_AGGREGATE =
  /(^|_)(score|weighted_score|weightedscore|total_score|average|rank)(_|$)/i;
const PROHIBITED_SENSITIVE =
  /(^|_)(prompt|transcript|private_reasoning|chain_of_thought|credential|secret|runtime_handle)(_|$)/i;
const EPSILON = 1e-9;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, canonical(value[key])]),
  );
}

function computedDigest(record) {
  const copy = structuredClone(record);
  if (copy.integrity) delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonical(copy)))
    .digest('hex')}`;
}

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function resolveRef(ref) {
  const resolved = path.resolve(REPO_ROOT, ref);
  if (resolved !== REPO_ROOT && !resolved.startsWith(`${REPO_ROOT}${path.sep}`)) return null;
  return resolved;
}

function add(findings, id, pathRef, message) {
  findings.push({ id, path: pathRef, message });
}

function sameSet(left, right) {
  return (
    Array.isArray(left) &&
    Array.isArray(right) &&
    left.length === right.length &&
    left.every(value => right.includes(value))
  );
}

function scanKeys(value, pathRef, findings) {
  if (Array.isArray(value))
    return value.forEach((child, index) => scanKeys(child, `${pathRef}[${index}]`, findings));
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.replace(/([a-z0-9])([A-Z])/g, '$1_$2');
    if (PROHIBITED_AGGREGATE.test(normalized))
      add(
        findings,
        'aggregate_score_prohibited',
        `${pathRef}.${key}`,
        'aggregate score and ranking fields are prohibited',
      );
    if (PROHIBITED_SENSITIVE.test(normalized))
      add(
        findings,
        'sensitive_field_prohibited',
        `${pathRef}.${key}`,
        'prompt bodies, private reasoning, secrets, and runtime handles are prohibited',
      );
    scanKeys(child, `${pathRef}.${key}`, findings);
  }
}

function validateSchema(schemaPath, record, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const validate = ajv.compile(readJson(schemaPath));
  if (validate(record)) return [];
  return (validate.errors || []).map(error => ({
    id: `${label}_schema`,
    path: error.instancePath || '$',
    message: error.message,
  }));
}

function validateIntegrity(record, findings, pathRef = '$') {
  if (record.integrity?.digest !== computedDigest(record))
    add(
      findings,
      'integrity_digest_mismatch',
      `${pathRef}.integrity.digest`,
      'canonical integrity digest does not match content',
    );
}

function catalogFindings(catalog) {
  const findings = [];
  if (catalog.kind !== 'engineering-evaluation-method-catalog/v1')
    add(findings, 'catalog_kind', '$.kind', 'unexpected method catalog kind');
  if (catalog.authorityEffect !== 'none')
    add(
      findings,
      'catalog_authority',
      '$.authorityEffect',
      'evaluation methods cannot grant authority',
    );
  const methodIds = catalog.methods.map(method => method.methodId);
  if (new Set(methodIds).size !== methodIds.length)
    add(findings, 'duplicate_method', '$.methods', 'method IDs must be unique');
  const evidence = new Set(catalog.evidenceLevels.map(level => level.id));
  const ceilings = new Set(catalog.claimCeilings);
  for (const [index, method] of catalog.methods.entries()) {
    if (!evidence.has(method.minimumEvidenceLevel))
      add(
        findings,
        'method_evidence_level',
        `$.methods[${index}].minimumEvidenceLevel`,
        'unknown evidence level',
      );
    if (!ceilings.has(method.maximumClaimCeiling))
      add(
        findings,
        'method_claim_ceiling',
        `$.methods[${index}].maximumClaimCeiling`,
        'unknown claim ceiling',
      );
    if (!method.requiredControls.length)
      add(
        findings,
        'method_controls_missing',
        `$.methods[${index}].requiredControls`,
        'methods require explicit controls',
      );
  }
  scanKeys(catalog, '$', findings);
  return findings;
}

function profileFindings(profile, catalog) {
  const findings = validateSchema(PATHS.profileSchema, profile, 'profile');
  scanKeys(profile, '$', findings);
  validateIntegrity(profile, findings);
  const methodIds = new Set(catalog.methods.map(method => method.methodId));
  const localMetricCatalog = readJson(PATHS.metricCatalog);
  const rsiMetricCatalog = readJson(PATHS.rsiCatalog);
  const knownMetricIds = new Set([
    ...localMetricCatalog.metrics.map(metric => metric.metricId),
    ...rsiMetricCatalog.commonLifecycleMetrics.map(metric => metric.metricId),
    ...rsiMetricCatalog.componentMetricSemantics
      .map(metric => metric.operationalMetricId)
      .filter(Boolean),
  ]);
  const stages = new Set(catalog.evaluationStages);
  const subjectKinds = new Set(catalog.subjectKinds);
  if (!profile.subjectKinds.every(kind => subjectKinds.has(kind)))
    add(
      findings,
      'profile_subject_kind',
      '$.subjectKinds',
      'profile contains an unknown subject kind',
    );
  if (!profile.applicableStages.every(stage => stages.has(stage)))
    add(
      findings,
      'profile_stage',
      '$.applicableStages',
      'profile contains an unknown evaluation stage',
    );
  const criteria = new Map();
  for (const [index, criterion] of profile.criteria.entries()) {
    if (criteria.has(criterion.criterionId))
      add(
        findings,
        'duplicate_criterion',
        `$.criteria[${index}].criterionId`,
        'criterion IDs must be unique',
      );
    criteria.set(criterion.criterionId, criterion);
    if (criterion.kind === 'mandatory' && !criterion.protected)
      add(
        findings,
        'mandatory_not_protected',
        `$.criteria[${index}].protected`,
        'mandatory criteria must be protected',
      );
    if (!criterion.activationStages.every(stage => profile.applicableStages.includes(stage)))
      add(
        findings,
        'criterion_stage_outside_profile',
        `$.criteria[${index}].activationStages`,
        'criterion stage must be enabled by the profile',
      );
    if (!criterion.allowedMethodIds.every(id => methodIds.has(id)))
      add(
        findings,
        'criterion_method_unknown',
        `$.criteria[${index}].allowedMethodIds`,
        'criterion references an unknown method',
      );
  }
  for (const [index, criterion] of profile.criteria.entries())
    for (const id of criterion.counterCriterionIds)
      if (!criteria.has(id))
        add(
          findings,
          'countercriterion_unknown',
          `$.criteria[${index}].counterCriterionIds`,
          'countercriterion must exist in the same profile',
        );
  for (const metricRef of profile.metricRefs)
    if (!knownMetricIds.has(metricRef))
      add(
        findings,
        'profile_metric_unknown',
        '$.metricRefs',
        `metric is not declared by an evaluation catalog: ${metricRef}`,
      );
  return findings;
}

function activeCriteria(profile, stage) {
  return profile.criteria.filter(criterion => criterion.activationStages.includes(stage));
}

function bindFile(binding, findings, pathRef) {
  const resolved = resolveRef(binding.ref);
  if (!resolved || !fs.existsSync(resolved))
    return add(
      findings,
      'binding_missing',
      `${pathRef}.ref`,
      'bound file is missing or outside the repository',
    );
  if (sha256File(resolved) !== binding.digest)
    add(
      findings,
      'binding_digest_mismatch',
      `${pathRef}.digest`,
      'binding does not match exact file bytes',
    );
}

function planFindings(plan, profile, catalog) {
  const findings = validateSchema(PATHS.planSchema, plan, 'plan');
  scanKeys(plan, '$', findings);
  validateIntegrity(plan, findings);
  if (!profile.applicableStages.includes(plan.evaluationStage))
    add(
      findings,
      'stage_not_applicable',
      '$.evaluationStage',
      'profile does not enable this stage',
    );
  if (!profile.subjectKinds.includes(plan.subject.subjectKind))
    add(
      findings,
      'subject_not_applicable',
      '$.subject.subjectKind',
      'profile does not cover this subject kind',
    );
  bindFile(plan.bindings.profile, findings, '$.bindings.profile');
  bindFile(plan.bindings.methodCatalog, findings, '$.bindings.methodCatalog');
  const subjectPath = resolveRef(plan.subject.subjectRef);
  if (!subjectPath || !fs.existsSync(subjectPath))
    add(findings, 'subject_missing', '$.subject.subjectRef', 'evaluation subject does not exist');
  else if (sha256File(subjectPath) !== plan.subject.subjectDigest)
    add(
      findings,
      'subject_digest_mismatch',
      '$.subject.subjectDigest',
      'evaluation subject digest is stale',
    );
  if (plan.freeze.profileDigest !== plan.bindings.profile.digest)
    add(
      findings,
      'profile_freeze_mismatch',
      '$.freeze.profileDigest',
      'frozen profile digest must match binding',
    );
  if (plan.freeze.methodCatalogDigest !== plan.bindings.methodCatalog.digest)
    add(
      findings,
      'catalog_freeze_mismatch',
      '$.freeze.methodCatalogDigest',
      'frozen method catalog digest must match binding',
    );
  if (!plan.freeze.frozenBeforeObservation)
    add(
      findings,
      'evaluation_not_prefrozen',
      '$.freeze.frozenBeforeObservation',
      'criteria and workload must be frozen before observing results',
    );

  const active = activeCriteria(profile, plan.evaluationStage);
  if (
    !sameSet(
      plan.objective.questionIds,
      active.map(criterion => criterion.questionId),
    )
  )
    add(
      findings,
      'question_coverage',
      '$.objective.questionIds',
      'objective questions must exactly cover active criteria',
    );
  const methodMap = new Map(catalog.methods.map(method => [method.methodId, method]));
  const criterionMap = new Map(active.map(criterion => [criterion.criterionId, criterion]));
  const claimIds = new Set();
  const covered = [];
  for (const [index, claim] of plan.claims.entries()) {
    const base = `$.claims[${index}]`;
    if (claimIds.has(claim.claimId))
      add(findings, 'duplicate_claim', `${base}.claimId`, 'claim IDs must be unique');
    claimIds.add(claim.claimId);
    const method = methodMap.get(claim.selectedMethodId);
    if (!method) {
      add(
        findings,
        'method_unknown',
        `${base}.selectedMethodId`,
        'claim references an unknown method',
      );
      continue;
    }
    if (!method.claimTypes.includes(claim.claimType))
      add(
        findings,
        'method_claim_incompatible',
        `${base}.claimType`,
        'method does not support this claim type',
      );
    if (!method.mediaKinds.includes(claim.mediaKind))
      add(
        findings,
        'method_media_incompatible',
        `${base}.mediaKind`,
        'method does not support this evaluation medium',
      );
    if (EVIDENCE_RANK[claim.evidenceFloor] < EVIDENCE_RANK[method.minimumEvidenceLevel])
      add(
        findings,
        'method_evidence_overclaim',
        `${base}.evidenceFloor`,
        'evidence floor is below the method minimum',
      );
    if (CLAIM_RANK[claim.requestedClaimCeiling] > CLAIM_RANK[method.maximumClaimCeiling])
      add(
        findings,
        'method_ceiling_overclaim',
        `${base}.requestedClaimCeiling`,
        'requested claim exceeds method ceiling',
      );
    for (const control of method.requiredControls)
      if (!claim.controls.includes(control))
        add(
          findings,
          'required_control_missing',
          `${base}.controls`,
          `method control is missing: ${control}`,
        );
    for (const criterionId of claim.criterionIds) {
      covered.push(criterionId);
      const criterion = criterionMap.get(criterionId);
      if (!criterion) {
        add(
          findings,
          'inactive_or_unknown_criterion',
          `${base}.criterionIds`,
          'claim references an inactive or unknown criterion',
        );
        continue;
      }
      if (claim.questionId !== criterion.questionId)
        add(
          findings,
          'claim_question_mismatch',
          `${base}.questionId`,
          'claim question must match its criterion',
        );
      if (!criterion.allowedMethodIds.includes(claim.selectedMethodId))
        add(
          findings,
          'criterion_method_incompatible',
          `${base}.selectedMethodId`,
          'criterion does not permit this method',
        );
      if (EVIDENCE_RANK[claim.evidenceFloor] < EVIDENCE_RANK[criterion.minimumEvidenceLevel])
        add(
          findings,
          'criterion_evidence_overclaim',
          `${base}.evidenceFloor`,
          'claim evidence floor is below criterion minimum',
        );
    }
  }
  if (
    !sameSet(
      covered,
      active.map(criterion => criterion.criterionId),
    ) ||
    new Set(covered).size !== covered.length
  )
    add(
      findings,
      'criterion_coverage',
      '$.claims',
      'claims must cover every active criterion exactly once',
    );
  const separated = [
    plan.roles.evaluatorRef,
    plan.roles.independentValidatorRef,
    plan.roles.decisionOwnerRef,
    plan.roles.acceptanceOwnerRef,
    plan.roles.effectOwnerRef,
  ];
  if (new Set(separated).size !== separated.length)
    add(
      findings,
      'role_separation',
      '$.roles',
      'evaluation, validation, decision, acceptance, and effect roles must be distinct',
    );
  return findings;
}

function derivedPerspectiveState(results) {
  if (!results.length || results.every(result => result.state === 'unavailable'))
    return 'unavailable';
  if (results.some(result => result.state === 'fails_mandatory')) return 'blocked';
  if (results.some(result => result.state === 'conflicting')) return 'conflicting';
  if (results.every(result => COMPLETE_STATES.has(result.state))) return 'supported';
  return 'partial';
}

function derivedDisposition(report, active, resultMap) {
  if (
    active.some(
      criterion =>
        criterion.kind === 'mandatory' &&
        resultMap.get(criterion.criterionId)?.state === 'fails_mandatory',
    )
  )
    return 'blocked';
  for (const criterion of active.filter(item => ['mandatory', 'qualifying'].includes(item.kind))) {
    const result = resultMap.get(criterion.criterionId);
    if (
      !result ||
      !COMPLETE_STATES.has(result.state) ||
      EVIDENCE_RANK[result.evidenceLevel] < EVIDENCE_RANK[criterion.minimumEvidenceLevel]
    )
      return 'require_context';
  }
  if (
    active.some(criterion => criterion.outcomeJoinRequired) &&
    report.outcomeJoin.state !== 'complete'
  )
    return 'require_context';
  if (report.independentReview.state !== 'verified') return 'require_context';
  return 'eligible_report_only';
}

function reportFindings(report, plan, profile, catalog) {
  const findings = validateSchema(PATHS.reportSchema, report, 'report');
  scanKeys(report, '$', findings);
  validateIntegrity(report, findings);
  if (
    report.evaluationId !== plan.evaluationId ||
    report.evaluationRevision !== plan.evaluationRevision ||
    report.evaluationStage !== plan.evaluationStage
  )
    add(
      findings,
      'report_plan_identity',
      '$',
      'report must match the exact evaluation plan identity and stage',
    );
  if (JSON.stringify(report.subject) !== JSON.stringify(plan.subject))
    add(
      findings,
      'report_subject_mismatch',
      '$.subject',
      'report subject must exactly match the plan',
    );
  bindFile(report.bindings.plan, findings, '$.bindings.plan');
  bindFile(report.bindings.profile, findings, '$.bindings.profile');
  bindFile(report.bindings.methodCatalog, findings, '$.bindings.methodCatalog');
  const active = activeCriteria(profile, report.evaluationStage);
  const activeMap = new Map(active.map(criterion => [criterion.criterionId, criterion]));
  const claimMap = new Map(plan.claims.map(claim => [claim.claimId, claim]));
  const resultMap = new Map();
  for (const [index, result] of report.criterionResults.entries()) {
    const base = `$.criterionResults[${index}]`;
    if (resultMap.has(result.criterionId))
      add(
        findings,
        'duplicate_criterion_result',
        `${base}.criterionId`,
        'criterion result IDs must be unique',
      );
    resultMap.set(result.criterionId, result);
    const criterion = activeMap.get(result.criterionId);
    const claim = claimMap.get(result.claimId);
    if (!criterion)
      add(
        findings,
        'result_inactive_criterion',
        `${base}.criterionId`,
        'result references an inactive criterion',
      );
    if (!claim || !claim.criterionIds.includes(result.criterionId))
      add(
        findings,
        'result_claim_mismatch',
        `${base}.claimId`,
        'result is not bound to its planned claim',
      );
    else if (result.methodId !== claim.selectedMethodId)
      add(
        findings,
        'result_method_mismatch',
        `${base}.methodId`,
        'result method differs from the frozen plan',
      );
    if (criterion?.kind === 'mandatory' && result.state === 'not_applicable')
      add(
        findings,
        'mandatory_not_applicable',
        `${base}.state`,
        'active mandatory criteria cannot be not applicable',
      );
    if (result.state === 'fails_mandatory' && criterion?.kind !== 'mandatory')
      add(
        findings,
        'nonmandatory_failure_state',
        `${base}.state`,
        'fails_mandatory is reserved for mandatory criteria',
      );
    if (COMPLETE_STATES.has(result.state) && !result.evidenceRefs.length)
      add(
        findings,
        'favorable_result_without_evidence',
        `${base}.evidenceRefs`,
        'supported results require evidence',
      );
    if (result.state === 'independently_verified' && report.independentReview.state !== 'verified')
      add(
        findings,
        'unverified_independent_state',
        `${base}.state`,
        'independently verified results require a verified independent review',
      );
  }
  if (
    !sameSet(
      [...resultMap.keys()],
      active.map(criterion => criterion.criterionId),
    )
  )
    add(
      findings,
      'report_criterion_coverage',
      '$.criterionResults',
      'report must cover every active criterion exactly once',
    );

  const expectedPerspectives = [
    'design',
    'development',
    'operation',
    'optimization',
    'maintenance',
  ];
  if (
    !sameSet(
      report.perspectiveResults.map(result => result.perspective),
      expectedPerspectives,
    )
  )
    add(
      findings,
      'perspective_coverage',
      '$.perspectiveResults',
      'all five perspectives must appear exactly once',
    );
  for (const [index, perspective] of report.perspectiveResults.entries()) {
    const expectedIds = active
      .filter(criterion => criterion.perspective === perspective.perspective)
      .map(criterion => criterion.criterionId);
    if (!sameSet(perspective.criterionIds, expectedIds))
      add(
        findings,
        'perspective_criterion_binding',
        `$.perspectiveResults[${index}].criterionIds`,
        'perspective criterion set does not match the active profile',
      );
    const expectedState = derivedPerspectiveState(
      expectedIds.map(id => resultMap.get(id)).filter(Boolean),
    );
    if (perspective.state !== expectedState)
      add(
        findings,
        'perspective_state_mismatch',
        `$.perspectiveResults[${index}].state`,
        `expected ${expectedState}`,
      );
  }
  for (const [index, metric] of report.metricObservations.entries()) {
    const base = `$.metricObservations[${index}]`;
    if (!profile.metricRefs.includes(metric.metricRef))
      add(
        findings,
        'metric_outside_profile',
        `${base}.metricRef`,
        'metric is not declared by the profile',
      );
    if (metric.status === 'observed') {
      if (metric.value === null || !metric.evidenceRefs.length || metric.evidenceLevel === 'E0')
        add(
          findings,
          'observed_metric_incomplete',
          base,
          'observed metrics need a value and evidence',
        );
      if (metric.denominator !== null && metric.denominator <= 0)
        add(
          findings,
          'metric_zero_denominator',
          `${base}.denominator`,
          'zero or negative denominators are invalid observations',
        );
    } else if (metric.value !== null || metric.numerator !== null || metric.denominator !== null)
      add(
        findings,
        'unavailable_metric_has_value',
        base,
        'unavailable metrics must preserve null values',
      );
  }
  if (
    active.some(criterion => criterion.outcomeJoinRequired) &&
    report.outcomeJoin.state === 'complete' &&
    (!report.outcomeJoin.acceptedOutcomeRef || !report.outcomeJoin.evidenceRefs.length)
  )
    add(
      findings,
      'outcome_join_incomplete',
      '$.outcomeJoin',
      'complete outcome joins require identity and evidence',
    );
  const expectedDisposition = derivedDisposition(report, active, resultMap);
  if (report.decision.disposition !== expectedDisposition)
    add(findings, 'decision_mismatch', '$.decision.disposition', `expected ${expectedDisposition}`);
  return findings;
}

function close(left, right) {
  return left === null ? right === null : right !== null && Math.abs(left - right) <= EPSILON;
}

function derivedCalibration(calibration) {
  const c = calibration.confusion;
  const negative = c.falseAllow + c.trueBlock;
  const positive = c.falseBlock + c.trueAllow;
  const total = negative + positive + c.abstained;
  const rated = negative + positive;
  const falseAllowRate = negative ? c.falseAllow / negative : null;
  const falseBlockRate = positive ? c.falseBlock / positive : null;
  const abstentionRate = total ? c.abstained / total : null;
  let chanceCorrectedAgreement = null;
  if (rated) {
    const observed = (c.trueAllow + c.trueBlock) / rated;
    const predictedAllow = (c.trueAllow + c.falseAllow) / rated;
    const actualAllow = (c.trueAllow + c.falseBlock) / rated;
    const expected = predictedAllow * actualAllow + (1 - predictedAllow) * (1 - actualAllow);
    if (Math.abs(1 - expected) > EPSILON)
      chanceCorrectedAgreement = (observed - expected) / (1 - expected);
  }
  const values = { falseAllowRate, falseBlockRate, abstentionRate, chanceCorrectedAgreement };
  const t = calibration.ownerThresholds;
  const meetsOwnerThresholds = Object.values(values).some(value => value === null)
    ? null
    : falseAllowRate <= t.maxFalseAllowRate &&
      falseBlockRate <= t.maxFalseBlockRate &&
      abstentionRate <= t.maxAbstentionRate &&
      chanceCorrectedAgreement >= t.minChanceCorrectedAgreement;
  return { ...values, meetsOwnerThresholds };
}

function calibrationFindings(calibration) {
  const findings = validateSchema(PATHS.calibrationSchema, calibration, 'calibration');
  scanKeys(calibration, '$', findings);
  validateIntegrity(calibration, findings);
  if (new Set(Object.values(calibration.roles)).size !== Object.keys(calibration.roles).length)
    add(
      findings,
      'calibration_role_separation',
      '$.roles',
      'candidate, validation, decision, and effect roles must be distinct',
    );
  const expected = derivedCalibration(calibration);
  for (const key of [
    'falseAllowRate',
    'falseBlockRate',
    'abstentionRate',
    'chanceCorrectedAgreement',
  ])
    if (!close(expected[key], calibration.metrics[key]))
      add(findings, 'calibration_metric_mismatch', `$.metrics.${key}`, `expected ${expected[key]}`);
  if (calibration.decision.meetsOwnerThresholds !== expected.meetsOwnerThresholds)
    add(
      findings,
      'calibration_decision_mismatch',
      '$.decision.meetsOwnerThresholds',
      `expected ${expected.meetsOwnerThresholds}`,
    );
  return findings;
}

function evaluateBundle({ profile, plan, report, catalog = readJson(PATHS.catalog) }) {
  return [
    ...catalogFindings(catalog),
    ...profileFindings(profile, catalog),
    ...planFindings(plan, profile, catalog),
    ...reportFindings(report, plan, profile, catalog),
  ];
}

function argsMap(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1)
    if (argv[i].startsWith('--'))
      result[argv[i].slice(2)] =
        argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[++i];
  return result;
}

function runCli(argv = process.argv.slice(2)) {
  const args = argsMap(argv);
  let findings = [];
  if (args['check-all']) {
    findings.push(
      ...evaluateBundle({
        profile: readJson(PATHS.workProfile),
        plan: readJson(PATHS.workPlan),
        report: readJson(PATHS.workReport),
      }),
    );
    findings.push(
      ...evaluateBundle({
        profile: readJson(PATHS.artifactProfile),
        plan: readJson(PATHS.artifactPlan),
        report: readJson(PATHS.artifactReport),
      }),
    );
    findings.push(
      ...evaluateBundle({
        profile: readJson(PATHS.loopArchitectureProfile),
        plan: readJson(PATHS.loopArchitecturePlan),
        report: readJson(PATHS.loopArchitectureReport),
      }),
    );
    findings.push(...calibrationFindings(readJson(PATHS.calibration)));
  } else if (args.calibration)
    findings = calibrationFindings(readJson(path.resolve(args.calibration)));
  else if (args.profile && args.plan && args.report)
    findings = evaluateBundle({
      profile: readJson(path.resolve(args.profile)),
      plan: readJson(path.resolve(args.plan)),
      report: readJson(path.resolve(args.report)),
    });
  else {
    process.stderr.write(
      'usage: check_engineering_evaluation.cjs --check-all | --profile <file> --plan <file> --report <file> | --calibration <file>\n',
    );
    return 2;
  }
  const output = { valid: findings.length === 0, findingCount: findings.length, findings };
  process.stdout.write(`${JSON.stringify(output, null, args.pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = runCli();

module.exports = {
  PATHS,
  readJson,
  computedDigest,
  sha256File,
  catalogFindings,
  profileFindings,
  planFindings,
  reportFindings,
  calibrationFindings,
  derivedCalibration,
  evaluateBundle,
  runCli,
};

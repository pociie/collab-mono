#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const PATHS = {
  schema: path.join(PACKAGE_ROOT, 'schemas/artifact-rsi-evaluation.schema.json'),
  catalog: path.join(PACKAGE_ROOT, 'vocabularies/artifact-rsi-evaluation-policy.json'),
  profileCatalog: path.join(
    REPO_ROOT,
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json',
  ),
  operationalCatalog: path.join(
    REPO_ROOT,
    'artifacts/agent-loop/observation/execution-supervision/operational-observability/vocabularies/operational-metric-policy.json',
  ),
  example: path.join(PACKAGE_ROOT, 'examples/artifact-rsi-evaluation.current.json'),
};

const REFS = {
  catalog:
    'artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/vocabularies/artifact-rsi-evaluation-policy.json',
  profileCatalog:
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json',
  operationalCatalog:
    'artifacts/agent-loop/observation/execution-supervision/operational-observability/vocabularies/operational-metric-policy.json',
};

const EPSILON = 1e-9;
const EVIDENCE_RANK = Object.freeze({ E0: 0, E1: 1, E2: 2, E3: 3, E4: 4, E5: 5 });
const CLAIM_RANK = Object.freeze({
  none: 0,
  descriptive: 1,
  associative: 2,
  comparative: 3,
  causal: 4,
});
const PROHIBITED_AGGREGATE = /(^|_)(score|weightedscore|total|average|rank)(_|$)/i;
const PROHIBITED_SENSITIVE =
  /(^|_)(prompt|transcript|private_reasoning|credential|secret|runtime_handle)(_|$)/i;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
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
  if (Array.isArray(value)) {
    value.forEach((child, index) => scanKeys(child, `${pathRef}[${index}]`, findings));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    const normalizedKey = key.replace(/([a-z0-9])([A-Z])/g, '$1_$2');
    if (PROHIBITED_AGGREGATE.test(normalizedKey))
      add(
        findings,
        'aggregate_score_prohibited',
        `${pathRef}.${key}`,
        'aggregate score fields are prohibited',
      );
    if (PROHIBITED_SENSITIVE.test(normalizedKey))
      add(
        findings,
        'sensitive_field_prohibited',
        `${pathRef}.${key}`,
        'sensitive runtime or reasoning fields are prohibited',
      );
    scanKeys(child, `${pathRef}.${key}`, findings);
  }
}

function profileByClass(profileCatalog, componentClass) {
  return profileCatalog.profiles.find(profile => profile.componentClass === componentClass);
}

function catalogFindings(catalog, profileCatalog = readJson(PATHS.profileCatalog)) {
  const findings = [];
  if (catalog.kind !== 'artifact-rsi-evaluation-catalog/v1')
    add(findings, 'catalog_kind', '$.kind', 'unexpected catalog kind');
  if (catalog.authorityEffect !== 'none')
    add(findings, 'catalog_authority', '$.authorityEffect', 'catalog must not grant authority');

  const expected = profileCatalog.profiles.flatMap(profile =>
    profile.metrics.map(metricId => `${profile.componentClass}:${metricId}`),
  );
  const actual = catalog.componentMetricSemantics.map(
    semantic => `${semantic.componentClass}:${semantic.componentMetricId}`,
  );
  if (!sameSet(expected, actual))
    add(
      findings,
      'catalog_profile_metric_parity',
      '$.componentMetricSemantics',
      'catalog must cover every profile metric exactly once',
    );
  if (new Set(actual).size !== actual.length)
    add(
      findings,
      'catalog_duplicate_metric',
      '$.componentMetricSemantics',
      'metric semantics must be unique',
    );

  const perspectiveIds = new Set(catalog.perspectives.map(item => item.id));
  const roles = new Set(catalog.metricRoles);
  const directions = new Set(catalog.directions);
  for (const [index, semantic] of catalog.componentMetricSemantics.entries()) {
    const base = `$.componentMetricSemantics[${index}]`;
    const profile = profileByClass(profileCatalog, semantic.componentClass);
    if (!profile)
      add(
        findings,
        'catalog_unknown_component_class',
        `${base}.componentClass`,
        'unknown component class',
      );
    if (!perspectiveIds.has(semantic.perspective))
      add(findings, 'catalog_unknown_perspective', `${base}.perspective`, 'unknown perspective');
    if (!roles.has(semantic.role))
      add(findings, 'catalog_unknown_role', `${base}.role`, 'unknown metric role');
    if (!directions.has(semantic.direction))
      add(findings, 'catalog_unknown_direction', `${base}.direction`, 'unknown direction');
    if (!(semantic.minimumEvidenceLevel in EVIDENCE_RANK))
      add(
        findings,
        'catalog_unknown_evidence_level',
        `${base}.minimumEvidenceLevel`,
        'unknown evidence level',
      );
    for (const countermetricId of semantic.countermetricIds || []) {
      if (!profile || !profile.metrics.includes(countermetricId))
        add(
          findings,
          'catalog_cross_profile_countermetric',
          `${base}.countermetricIds`,
          'countermetrics must exist in the same RSI profile',
        );
    }
    if (!semantic.countermetricIds || semantic.countermetricIds.length === 0)
      add(
        findings,
        'catalog_missing_countermetric',
        `${base}.countermetricIds`,
        'every metric needs an anti-gaming countermetric',
      );
  }
  return findings;
}

function derivedPerspectiveState(perspective) {
  if (!perspective.activated) return 'unavailable';
  const states = perspective.criterionResults.map(result => result.state);
  if (states.includes('fails_mandatory')) return 'blocked';
  if (states.includes('conflicting')) return 'conflicting';
  if (states.length > 0 && states.every(state => state === 'supported')) return 'supported';
  if (states.length > 0 && states.every(state => state === 'unavailable')) return 'unavailable';
  return 'partial';
}

function derivedMetricOutcome(metric) {
  if (
    metric.baseline.status !== 'observed' ||
    metric.candidate.status !== 'observed' ||
    metric.delta.status !== 'computed'
  )
    return 'unavailable';
  if (EVIDENCE_RANK[metric.evidenceLevel] < EVIDENCE_RANK.E3) return 'observed_only';
  if (metric.delta.interval && metric.delta.interval.lower <= 0 && metric.delta.interval.upper >= 0)
    return 'inconclusive';
  const delta = metric.delta.absolute;
  if (Math.abs(delta) <= EPSILON) return 'unchanged';
  if (metric.direction === 'increase') return delta > 0 ? 'improved' : 'regressed';
  if (metric.direction === 'decrease') return delta < 0 ? 'improved' : 'regressed';
  if (metric.direction === 'invariant') return 'regressed';
  return 'observed_only';
}

function aggregateOutcome(metrics, role) {
  const states = metrics.filter(metric => metric.role === role).map(metric => metric.outcomeState);
  if (states.length === 0 || states.every(state => state === 'unavailable')) return 'unavailable';
  if (states.includes('regressed')) return 'regressed';
  if (states.includes('improved')) return 'improved';
  if (states.every(state => state === 'unchanged')) return 'unchanged';
  return 'inconclusive';
}

function aggregateProtected(metrics, role) {
  const states = metrics.filter(metric => metric.role === role).map(metric => metric.outcomeState);
  if (states.includes('conflicting')) return 'conflicting';
  if (states.includes('regressed')) return 'regressed';
  if (
    states.length === 0 ||
    states.some(state => ['unavailable', 'observed_only', 'inconclusive'].includes(state))
  )
    return 'unavailable';
  return 'passed';
}

function derivedDecision(record) {
  const metrics = record.metricEvaluations;
  const primaryOutcomeState = aggregateOutcome(metrics, 'primary_outcome');
  const protectedGuardrailState = aggregateProtected(metrics, 'guardrail');
  const sustainabilityState = aggregateProtected(metrics, 'sustainability');
  const efficiencyMetrics = metrics.filter(metric => metric.role === 'efficiency');
  let efficiencyComparisonState = 'unavailable';
  if (
    efficiencyMetrics.some(
      metric => metric.baseline.status === 'observed' || metric.candidate.status === 'observed',
    )
  )
    efficiencyComparisonState = 'observed';
  if (
    efficiencyMetrics.length > 0 &&
    efficiencyMetrics.every(metric =>
      ['improved', 'unchanged', 'regressed'].includes(metric.outcomeState),
    )
  )
    efficiencyComparisonState = 'comparable';

  const joins = metrics.map(metric => metric.acceptedOutcomeJoin);
  const acceptedOutcomeJoin = joins.every(join => join === 'complete')
    ? 'complete'
    : joins.some(join => join === 'complete' || join === 'partial')
      ? 'partial'
      : 'unavailable';
  const independentReviewState =
    record.measurementPlan.independenceState === 'independently_verified'
      ? 'complete'
      : record.measurementPlan.independenceState === 'declared'
        ? 'planned'
        : 'unavailable';
  const perspectives = record.perspectiveEvaluations.filter(item => item.activated);
  const hardFailure =
    perspectives.some(item => ['blocked', 'conflicting'].includes(item.state)) ||
    primaryOutcomeState === 'regressed' ||
    ['regressed', 'conflicting'].includes(protectedGuardrailState) ||
    ['regressed', 'conflicting'].includes(sustainabilityState);
  const sustainabilityRequired = metrics.some(metric => metric.role === 'sustainability');
  const guardrailRequired = metrics.some(metric => metric.role === 'guardrail');
  const comparablePlan =
    record.measurementPlan.baselineWindowRef !== null &&
    record.measurementPlan.candidateWindowRef !== null &&
    record.measurementPlan.workloadIdentityRef !== null &&
    record.measurementPlan.baselineSampleSize > 0 &&
    record.measurementPlan.candidateSampleSize > 0;
  const eligible =
    !hardFailure &&
    perspectives.length > 0 &&
    perspectives.every(item => item.state === 'supported') &&
    primaryOutcomeState === 'improved' &&
    (!guardrailRequired || protectedGuardrailState === 'passed') &&
    (!sustainabilityRequired || sustainabilityState === 'passed') &&
    acceptedOutcomeJoin === 'complete' &&
    record.subject.acceptedOutcomeRef !== null &&
    independentReviewState === 'complete' &&
    record.measurementPlan.missingnessState === 'complete' &&
    record.measurementPlan.frozenBeforeCandidate &&
    comparablePlan &&
    CLAIM_RANK[record.measurementPlan.claimCeiling] >= CLAIM_RANK.comparative;

  const disposition = hardFailure
    ? 'blocked'
    : eligible
      ? 'eligible_report_only'
      : 'require_context';
  const reasonCodes = [];
  if (hardFailure) reasonCodes.push('mandatory_non_regression_failed');
  if (eligible) reasonCodes.push('bounded_improvement_evidence_complete');
  if (!hardFailure && !eligible) {
    if (primaryOutcomeState !== 'improved')
      reasonCodes.push('comparative_primary_improvement_missing');
    if (guardrailRequired && protectedGuardrailState !== 'passed')
      reasonCodes.push('guardrail_evidence_incomplete');
    if (sustainabilityRequired && sustainabilityState !== 'passed')
      reasonCodes.push('sustainability_evidence_incomplete');
    if (acceptedOutcomeJoin !== 'complete') reasonCodes.push('accepted_outcome_join_incomplete');
    if (record.subject.acceptedOutcomeRef === null)
      reasonCodes.push('accepted_outcome_ref_missing');
    if (independentReviewState !== 'complete') reasonCodes.push('independent_review_incomplete');
    if (record.measurementPlan.missingnessState !== 'complete')
      reasonCodes.push('missingness_unresolved');
    if (!record.measurementPlan.frozenBeforeCandidate)
      reasonCodes.push('measurement_plan_not_frozen');
    if (!comparablePlan) reasonCodes.push('measurement_comparability_incomplete');
    if (CLAIM_RANK[record.measurementPlan.claimCeiling] < CLAIM_RANK.comparative)
      reasonCodes.push('claim_ceiling_insufficient');
    if (perspectives.some(item => item.state !== 'supported'))
      reasonCodes.push('lifecycle_perspective_incomplete');
  }
  return {
    primaryOutcomeState,
    protectedGuardrailState,
    sustainabilityState,
    efficiencyComparisonState,
    acceptedOutcomeJoin,
    independentReviewState,
    disposition,
    reasonCodes,
  };
}

function observationFindings(observation, semantic, pathRef, findings) {
  if (observation.status === 'unavailable') {
    if (
      [
        observation.value,
        observation.numerator,
        observation.denominator,
        observation.windowRef,
      ].some(value => value !== null)
    )
      add(
        findings,
        'unavailable_observation_has_value',
        pathRef,
        'unavailable observations must retain typed null values',
      );
    if (observation.evidenceRefs.length > 0)
      add(
        findings,
        'unavailable_observation_has_evidence',
        `${pathRef}.evidenceRefs`,
        'unavailable observations cannot cite observed evidence',
      );
    return;
  }
  if (observation.status === 'observed' && observation.value === null)
    add(findings, 'observed_value_missing', `${pathRef}.value`, 'observed value is required');
  if (observation.status === 'observed' && observation.evidenceRefs.length === 0)
    add(
      findings,
      'observed_evidence_missing',
      `${pathRef}.evidenceRefs`,
      'observed values require evidence',
    );
  if (semantic.denominator !== 'none' && observation.status === 'observed') {
    if (!(observation.denominator > 0))
      add(
        findings,
        'zero_or_missing_denominator',
        `${pathRef}.denominator`,
        'observed rates require a positive denominator',
      );
    if (observation.numerator === null)
      add(
        findings,
        'numerator_missing',
        `${pathRef}.numerator`,
        'observed rates require a numerator',
      );
    if (
      observation.denominator > 0 &&
      observation.numerator !== null &&
      Math.abs(observation.value - observation.numerator / observation.denominator) > EPSILON
    )
      add(
        findings,
        'observation_arithmetic_mismatch',
        `${pathRef}.value`,
        'value must equal numerator / denominator',
      );
  }
}

function evaluationFindings(record, options = {}) {
  const catalog = options.catalog || readJson(PATHS.catalog);
  const profileCatalog = options.profileCatalog || readJson(PATHS.profileCatalog);
  const schema = options.schema || readJson(PATHS.schema);
  const findings = [...catalogFindings(catalog, profileCatalog)];
  scanKeys(record, '$', findings);
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  if (!validate(record)) {
    for (const error of validate.errors || [])
      add(findings, 'schema', error.instancePath || '$', error.message || 'schema violation');
    return findings;
  }
  const bindingExpectations = [
    ['evaluationCatalog', REFS.catalog, PATHS.catalog],
    ['rsiProfileCatalog', REFS.profileCatalog, PATHS.profileCatalog],
    ['operationalMetricCatalog', REFS.operationalCatalog, PATHS.operationalCatalog],
  ];
  for (const [id, ref, filePath] of bindingExpectations) {
    if (record.bindings[id].ref !== ref)
      add(findings, 'binding_ref_mismatch', `$.bindings.${id}.ref`, `must equal ${ref}`);
    if (record.bindings[id].digest !== sha256File(filePath))
      add(
        findings,
        'binding_digest_mismatch',
        `$.bindings.${id}.digest`,
        'bound source digest is stale',
      );
  }

  const subjectPath = path.resolve(REPO_ROOT, record.subject.artifactRef);
  if (!subjectPath.startsWith(`${REPO_ROOT}${path.sep}`) || !fs.existsSync(subjectPath))
    add(
      findings,
      'subject_missing',
      '$.subject.artifactRef',
      'subject must resolve inside the repository',
    );
  else if (record.subject.artifactDigest !== sha256File(subjectPath))
    add(findings, 'subject_digest_mismatch', '$.subject.artifactDigest', 'subject digest is stale');

  const profile = profileByClass(profileCatalog, record.subject.componentClass);
  if (!profile)
    add(
      findings,
      'unknown_component_class',
      '$.subject.componentClass',
      'unknown RSI component class',
    );
  else {
    if (profile.profileId !== record.subject.rsiProfileId)
      add(
        findings,
        'profile_binding_mismatch',
        '$.subject.rsiProfileId',
        'profile does not match component class',
      );
    if (!profile.allowedCandidateOperations.includes(record.subject.operation))
      add(
        findings,
        'operation_not_allowed',
        '$.subject.operation',
        'operation is not allowed for the selected profile',
      );
  }

  const roles = Object.values(record.roleBindings);
  if (new Set(roles).size !== roles.length)
    add(
      findings,
      'role_separation_violation',
      '$.roleBindings',
      'criterion, measurement, validation, decision, acceptance and effect roles must be distinct',
    );

  const design = catalog.evaluationDesigns.find(
    item => item.id === record.measurementPlan.designId,
  );
  if (!design)
    add(
      findings,
      'unknown_evaluation_design',
      '$.measurementPlan.designId',
      'unknown evaluation design',
    );
  else if (CLAIM_RANK[record.measurementPlan.claimCeiling] > CLAIM_RANK[design.maximumClaim])
    add(
      findings,
      'claim_ceiling_exceeds_design',
      '$.measurementPlan.claimCeiling',
      'claim ceiling exceeds the selected design',
    );

  const expectedPerspectiveIds = catalog.perspectives.map(item => item.id);
  const actualPerspectiveIds = record.perspectiveEvaluations.map(item => item.perspectiveId);
  if (!sameSet(expectedPerspectiveIds, actualPerspectiveIds))
    add(
      findings,
      'perspective_coverage_mismatch',
      '$.perspectiveEvaluations',
      'all lifecycle perspectives must occur exactly once',
    );
  const activation = catalog.operationActivations.find(
    item => item.operation === record.subject.operation,
  );
  for (const [index, perspective] of record.perspectiveEvaluations.entries()) {
    const expected = catalog.perspectives.find(item => item.id === perspective.perspectiveId);
    if (
      expected &&
      !sameSet(
        expected.mandatoryCriteria,
        perspective.criterionResults.map(item => item.criterionId),
      )
    )
      add(
        findings,
        'criterion_coverage_mismatch',
        `$.perspectiveEvaluations[${index}].criterionResults`,
        'mandatory criteria must occur exactly once',
      );
    const derived = derivedPerspectiveState(perspective);
    if (perspective.state !== derived)
      add(
        findings,
        'perspective_state_mismatch',
        `$.perspectiveEvaluations[${index}].state`,
        `must equal derived state ${derived}`,
      );
    if (
      activation &&
      activation.requiredPerspectives.includes(perspective.perspectiveId) &&
      !perspective.activated
    )
      add(
        findings,
        'required_perspective_inactive',
        `$.perspectiveEvaluations[${index}].activated`,
        'operation requires this perspective',
      );
  }

  const expectedMetricIds = profile ? profile.metrics : [];
  const actualMetricIds = record.metricEvaluations.map(item => item.componentMetricId);
  if (!sameSet(expectedMetricIds, actualMetricIds))
    add(
      findings,
      'profile_metric_coverage_mismatch',
      '$.metricEvaluations',
      'evaluation must cover every selected RSI profile metric exactly once',
    );
  if (new Set(actualMetricIds).size !== actualMetricIds.length)
    add(
      findings,
      'duplicate_metric_evaluation',
      '$.metricEvaluations',
      'metric evaluations must be unique',
    );

  for (const [index, metric] of record.metricEvaluations.entries()) {
    const base = `$.metricEvaluations[${index}]`;
    const semantic = catalog.componentMetricSemantics.find(
      item =>
        item.componentClass === record.subject.componentClass &&
        item.componentMetricId === metric.componentMetricId,
    );
    if (!semantic) {
      add(
        findings,
        'metric_semantics_missing',
        `${base}.componentMetricId`,
        'metric has no semantic catalog entry',
      );
      continue;
    }
    for (const key of ['perspective', 'role', 'direction', 'unit']) {
      if (metric[key] !== semantic[key])
        add(
          findings,
          'metric_semantics_mismatch',
          `${base}.${key}`,
          `must equal catalog value ${semantic[key]}`,
        );
    }
    if (!sameSet(metric.countermetricRefs, semantic.countermetricIds))
      add(
        findings,
        'countermetric_mismatch',
        `${base}.countermetricRefs`,
        'countermetrics must equal the anti-gaming catalog set',
      );
    observationFindings(metric.baseline, semantic, `${base}.baseline`, findings);
    observationFindings(metric.candidate, semantic, `${base}.candidate`, findings);

    const comparable =
      metric.baseline.status === 'observed' && metric.candidate.status === 'observed';
    if (comparable && metric.delta.status !== 'computed')
      add(
        findings,
        'delta_missing',
        `${base}.delta.status`,
        'comparable observations require a computed delta',
      );
    if (!comparable && metric.delta.status !== 'unavailable')
      add(
        findings,
        'delta_without_comparable_observations',
        `${base}.delta.status`,
        'delta requires two observed values',
      );
    if (metric.delta.status === 'computed') {
      const expectedAbsolute = metric.candidate.value - metric.baseline.value;
      if (Math.abs(metric.delta.absolute - expectedAbsolute) > EPSILON)
        add(
          findings,
          'delta_arithmetic_mismatch',
          `${base}.delta.absolute`,
          'absolute delta must equal candidate minus baseline',
        );
      const expectedRelative =
        Math.abs(metric.baseline.value) <= EPSILON
          ? null
          : expectedAbsolute / metric.baseline.value;
      if (
        (expectedRelative === null && metric.delta.relative !== null) ||
        (expectedRelative !== null && Math.abs(metric.delta.relative - expectedRelative) > EPSILON)
      )
        add(
          findings,
          'relative_delta_arithmetic_mismatch',
          `${base}.delta.relative`,
          'relative delta is inconsistent with baseline',
        );
      if (metric.delta.interval && metric.delta.interval.lower > metric.delta.interval.upper)
        add(
          findings,
          'invalid_uncertainty_interval',
          `${base}.delta.interval`,
          'interval lower bound must not exceed upper bound',
        );
    } else if (
      [metric.delta.absolute, metric.delta.relative, metric.delta.interval].some(
        value => value !== null,
      )
    ) {
      add(
        findings,
        'unavailable_delta_has_value',
        `${base}.delta`,
        'unavailable delta must use typed null values',
      );
    }

    const derivedOutcome = derivedMetricOutcome(metric);
    if (metric.outcomeState !== derivedOutcome)
      add(
        findings,
        'metric_outcome_mismatch',
        `${base}.outcomeState`,
        `must equal derived outcome ${derivedOutcome}`,
      );
    if (
      ['improved', 'unchanged', 'regressed'].includes(metric.outcomeState) &&
      EVIDENCE_RANK[metric.evidenceLevel] < EVIDENCE_RANK[semantic.minimumEvidenceLevel]
    )
      add(
        findings,
        'evidence_below_metric_minimum',
        `${base}.evidenceLevel`,
        'outcome claim is below the metric evidence floor',
      );
    if (
      ['improved', 'unchanged', 'regressed'].includes(metric.outcomeState) &&
      CLAIM_RANK[record.measurementPlan.claimCeiling] < CLAIM_RANK.comparative
    )
      add(
        findings,
        'metric_claim_exceeds_plan',
        `${base}.outcomeState`,
        'comparative metric outcomes require a comparative-or-stronger frozen claim ceiling',
      );
    if (
      design &&
      ['improved', 'unchanged', 'regressed'].includes(metric.outcomeState) &&
      EVIDENCE_RANK[metric.evidenceLevel] < EVIDENCE_RANK[design.minimumEvidenceLevel]
    )
      add(
        findings,
        'evidence_below_design_minimum',
        `${base}.evidenceLevel`,
        'outcome claim is below the selected evaluation design evidence floor',
      );
    if (metric.evidenceLevel === 'E0' && metric.evidenceRefs.length > 0)
      add(findings, 'e0_has_evidence', `${base}.evidenceRefs`, 'E0 must not claim evidence');
    if (metric.evidenceLevel !== 'E0' && metric.evidenceRefs.length === 0)
      add(
        findings,
        'metric_evidence_missing',
        `${base}.evidenceRefs`,
        'non-E0 evidence levels require evidence references',
      );
  }

  const expectedDecision = derivedDecision(record);
  for (const key of Object.keys(expectedDecision)) {
    const equal = Array.isArray(expectedDecision[key])
      ? sameSet(record.decision[key], expectedDecision[key])
      : record.decision[key] === expectedDecision[key];
    if (!equal)
      add(
        findings,
        'decision_mismatch',
        `$.decision.${key}`,
        `must equal the non-compensatory derived decision ${JSON.stringify(expectedDecision[key])}`,
      );
  }
  if (record.decision.disposition === 'eligible_report_only' && record.authorityEffect !== 'none')
    add(
      findings,
      'authority_promotion_prohibited',
      '$.authorityEffect',
      'evaluation cannot grant execution or acceptance authority',
    );
  if (record.integrity.digest !== computedDigest(record))
    add(
      findings,
      'integrity_digest_mismatch',
      '$.integrity.digest',
      'canonical integrity digest is stale',
    );
  return findings;
}

function markdownReport(record, findings) {
  const status = findings.length === 0 ? 'PASS' : 'FAIL';
  const lines = [
    '# Artifact RSI evaluation check',
    '',
    `- status: \`${status}\``,
    `- evaluation: \`${record.evaluationId || 'unavailable'}\``,
    `- disposition: \`${record.decision?.disposition || 'unavailable'}\``,
    `- authority effect: \`${record.authorityEffect || 'unavailable'}\``,
    `- findings: \`${findings.length}\``,
  ];
  if (findings.length) {
    lines.push('', '## Findings', '');
    findings.forEach(item => lines.push(`- \`${item.id}\` at \`${item.path}\`: ${item.message}`));
  }
  return `${lines.join('\n')}\n`;
}

function main(argv = process.argv.slice(2)) {
  const input = argv.find(value => !value.startsWith('--')) || PATHS.example;
  const format = argv.includes('--json') ? 'json' : 'markdown';
  const record = readJson(path.resolve(input));
  const findings = evaluationFindings(record);
  if (format === 'json')
    process.stdout.write(
      `${JSON.stringify({ acceptedAsEvidence: findings.length === 0, authorityEffect: 'none', findings }, null, 2)}\n`,
    );
  else process.stdout.write(markdownReport(record, findings));
  process.exitCode = findings.length === 0 ? 0 : 1;
}

if (require.main === module) main();

module.exports = {
  PATHS,
  REFS,
  catalogFindings,
  computedDigest,
  derivedDecision,
  derivedMetricOutcome,
  derivedPerspectiveState,
  evaluationFindings,
  sha256File,
};

#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const PATHS = Object.freeze({
  assessmentSchema: path.join(
    PACKAGE_ROOT,
    'schemas/knowledge-lifecycle-rubric-assessment.schema.json',
  ),
  profileSchema: path.join(PACKAGE_ROOT, 'schemas/knowledge-lifecycle-rubric-profile.schema.json'),
  profile: path.join(PACKAGE_ROOT, 'profiles/knowledge-lifecycle-rubric.profile.json'),
  metricCatalog: path.join(
    PACKAGE_ROOT,
    'vocabularies/knowledge-lifecycle-rubric-metric-policy.json',
  ),
  example: path.join(PACKAGE_ROOT, 'examples/knowledge-lifecycle-rubric-assessment.example.json'),
});
const PROFILE_REF =
  'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/profiles/knowledge-lifecycle-rubric.profile.json';
const METRIC_CATALOG_REF =
  'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/vocabularies/knowledge-lifecycle-rubric-metric-policy.json';
const EVIDENCE_RANK = Object.freeze({ E0: 0, E1: 1, E2: 2, E3: 3, E4: 4, E5: 5 });
const COMPLETE_ANCHORS = new Set(['supported', 'independently_verified']);
const INCOMPLETE_ANCHORS = new Set(['unavailable', 'conflicting', 'partially_supported']);
const PROHIBITED_AGGREGATE =
  /(^|_)(score|weighted_score|weightedscore|total|average|mean|rank|weight)(_|$)/i;
const PROHIBITED_SENSITIVE =
  /(^|_)(prompt|transcript|private_reasoning|chain_of_thought|credential|secret|runtime_handle)(_|$)/i;
const ABSOLUTE_PATH = /(^|[\s"'])(?:\/[A-Za-z0-9_.-]+\/|[A-Za-z]:\\)/;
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

function resolveRepoRef(ref) {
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
    left.every(item => right.includes(item))
  );
}

function schemaFindings(schemaPath, record, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(readJson(schemaPath));
  if (validate(record)) return [];
  return (validate.errors || []).map(error => ({
    id: `${label}_schema`,
    path: error.instancePath || '$',
    message: error.message,
  }));
}

function scanPortable(value, pathRef, findings) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanPortable(item, `${pathRef}[${index}]`, findings));
    return;
  }
  if (typeof value === 'string') {
    if (ABSOLUTE_PATH.test(value))
      add(
        findings,
        'absolute_local_path_prohibited',
        pathRef,
        'portable records cannot contain absolute local paths',
      );
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.replace(/([a-z0-9])([A-Z])/g, '$1_$2');
    if (PROHIBITED_AGGREGATE.test(normalized))
      add(
        findings,
        'aggregate_score_prohibited',
        `${pathRef}.${key}`,
        'scalar aggregation, weighting, and ranking fields are prohibited',
      );
    if (PROHIBITED_SENSITIVE.test(normalized) && child !== false)
      add(
        findings,
        'sensitive_field_prohibited',
        `${pathRef}.${key}`,
        'prompt bodies, transcripts, private reasoning, secrets, and runtime handles are prohibited',
      );
    scanPortable(child, `${pathRef}.${key}`, findings);
  }
}

function checkProfile(profile, findings) {
  findings.push(...schemaFindings(PATHS.profileSchema, profile, 'profile'));
  const criterionIds = profile.criteria.map(item => item.criterionId);
  if (new Set(criterionIds).size !== criterionIds.length)
    add(
      findings,
      'profile_criterion_duplicate',
      '$profile.criteria',
      'criterion IDs must be unique',
    );
  const declaredStages = new Set(profile.stages);
  for (const criterion of profile.criteria) {
    if (criterion.applicableStages.some(stage => !declaredStages.has(stage)))
      add(
        findings,
        'profile_stage_unknown',
        `$profile.criteria.${criterion.criterionId}`,
        'criterion uses an undeclared stage',
      );
    if (criterion.protected && criterion.kind !== 'mandatory')
      add(
        findings,
        'protected_criterion_not_mandatory',
        `$profile.criteria.${criterion.criterionId}`,
        'protected criteria must be mandatory',
      );
  }
  const expectedProtected = profile.criteria
    .filter(item => item.protected)
    .map(item => item.criterionId);
  if (!sameSet(profile.protectedCriterionIds, expectedProtected))
    add(
      findings,
      'profile_protected_union_invalid',
      '$profile.protectedCriterionIds',
      'protected union must equal all protected criteria',
    );
  for (const stage of profile.stages) {
    const mandatory = profile.criteria.some(
      item => item.kind === 'mandatory' && item.applicableStages.includes(stage),
    );
    if (!mandatory)
      add(
        findings,
        'profile_stage_without_mandatory',
        `$profile.stageRoutes.${stage}`,
        'each stage requires a mandatory criterion',
      );
    if (!Array.isArray(profile.stageRoutes[stage]) || profile.stageRoutes[stage].length === 0)
      add(
        findings,
        'profile_stage_without_route',
        `$profile.stageRoutes.${stage}`,
        'each stage requires a candidate route',
      );
  }
}

function checkMetricCatalog(catalog, findings) {
  if (
    catalog.kind !== 'knowledge-lifecycle-rubric-metric-catalog/v1' ||
    catalog.schemaVersion !== 1 ||
    catalog.status !== 'report_only' ||
    catalog.authorityEffect !== 'none' ||
    catalog.aggregationPolicy !== 'separate_dimensions_no_global_score'
  )
    add(
      findings,
      'metric_catalog_identity_invalid',
      '$metricCatalog',
      'metric catalog identity or authority boundary is invalid',
    );
  const ids = (catalog.metrics || []).map(item => item.metricId);
  if (ids.length === 0 || new Set(ids).size !== ids.length)
    add(
      findings,
      'metric_catalog_metric_invalid',
      '$metricCatalog.metrics',
      'metric IDs must be non-empty and unique',
    );
}

function deriveDisposition(results, criteriaById) {
  let requireContext = false;
  for (const result of results) {
    const criterion = criteriaById.get(result.criterionId);
    if (!criterion) continue;
    if (criterion.kind === 'mandatory' && result.anchor === 'fails_mandatory') return 'blocked';
    if (INCOMPLETE_ANCHORS.has(result.anchor)) requireContext = true;
    if (
      COMPLETE_ANCHORS.has(result.anchor) &&
      EVIDENCE_RANK[result.evidenceLevel] < EVIDENCE_RANK[criterion.minimumEvidenceLevel]
    )
      requireContext = true;
  }
  return requireContext ? 'require_context' : 'eligible_report_only';
}

function checkAssessment(assessment, options = {}) {
  const findings = [];
  const profile = options.profile || readJson(PATHS.profile);
  const metricCatalog = options.metricCatalog || readJson(PATHS.metricCatalog);
  checkProfile(profile, findings);
  checkMetricCatalog(metricCatalog, findings);
  findings.push(...schemaFindings(PATHS.assessmentSchema, assessment, 'assessment'));
  scanPortable(assessment, '$', findings);

  const target = assessment.target || {};
  const targetPath = resolveRepoRef(target.targetRef || '');
  if (!targetPath || !fs.existsSync(targetPath))
    add(
      findings,
      'target_ref_invalid',
      '$.target.targetRef',
      'target must resolve to an existing repository file',
    );
  else {
    if (target.targetDigest !== sha256File(targetPath))
      add(
        findings,
        'target_digest_stale',
        '$.target.targetDigest',
        'target digest does not match the current file',
      );
    if (
      target.surface === 'reusable_knowledge_page' &&
      !target.targetRef.startsWith('artifacts/knowledge/')
    )
      add(
        findings,
        'target_surface_mismatch',
        '$.target.surface',
        'reusable knowledge pages must be under artifacts/knowledge',
      );
    if (
      target.surface === 'project_reference_projection' &&
      !target.targetRef.startsWith('docs/reference/')
    )
      add(
        findings,
        'target_surface_mismatch',
        '$.target.surface',
        'project reference projections must be under docs/reference',
      );
  }

  const resolution = assessment.rubricResolution || {};
  if (
    resolution.profileRef !== PROFILE_REF ||
    resolution.profileDigest !== sha256File(PATHS.profile)
  )
    add(
      findings,
      'profile_binding_stale',
      '$.rubricResolution.profileRef',
      'assessment must bind the exact lifecycle profile file and digest',
    );
  if (
    resolution.metricCatalogRef !== METRIC_CATALOG_REF ||
    resolution.metricCatalogDigest !== sha256File(PATHS.metricCatalog)
  )
    add(
      findings,
      'metric_catalog_binding_stale',
      '$.rubricResolution.metricCatalogRef',
      'assessment must bind the exact metric catalog file and digest',
    );

  const activeCriteria = profile.criteria.filter(item =>
    item.applicableStages.includes(assessment.stage),
  );
  const activeIds = activeCriteria.map(item => item.criterionId);
  if (!sameSet(resolution.activeCriterionIds, activeIds))
    add(
      findings,
      'active_criterion_set_invalid',
      '$.rubricResolution.activeCriterionIds',
      'active criteria must exactly match the selected stage',
    );
  const protectedIds = activeCriteria.filter(item => item.protected).map(item => item.criterionId);
  if (!sameSet(resolution.protectedUnionCriterionIds, protectedIds))
    add(
      findings,
      'protected_union_weakened',
      '$.rubricResolution.protectedUnionCriterionIds',
      'active protected criteria cannot be omitted or supplemented',
    );

  const basisRefs = new Set([
    ...(assessment.context?.constraintRefs || []),
    ...(assessment.context?.sourceRefs || []),
    ...(assessment.context?.feedbackRefs || []),
    ...(assessment.context?.biasConcernRefs || []),
  ]);
  const taskCriteria = resolution.taskCriteria || [];
  const taskIds = taskCriteria.map(item => item.criterionId);
  if (new Set(taskIds).size !== taskIds.length || taskIds.some(id => activeIds.includes(id)))
    add(
      findings,
      'task_criterion_identity_invalid',
      '$.rubricResolution.taskCriteria',
      'task criterion IDs must be unique and must not shadow the profile',
    );
  const contextExpiry = Date.parse(assessment.context?.validityWindow?.expiresAt || '');
  const resolutionExpiry = Date.parse(resolution.resolutionExpiresAt || '');
  for (const criterion of taskCriteria) {
    if (criterion.basisRefs.some(ref => !basisRefs.has(ref)))
      add(
        findings,
        'task_criterion_basis_invalid',
        `$.rubricResolution.taskCriteria.${criterion.criterionId}`,
        'task criterion basis must be a bound source, constraint, bias concern, or feedback ref',
      );
    const expiry = Date.parse(criterion.expiresAt);
    if (expiry > resolutionExpiry || expiry > contextExpiry)
      add(
        findings,
        'task_criterion_expiry_invalid',
        `$.rubricResolution.taskCriteria.${criterion.criterionId}`,
        'task criterion cannot outlive rubric resolution or context',
      );
  }
  const opened = Date.parse(assessment.context?.validityWindow?.openedAt || '');
  if (!(opened < contextExpiry) || resolutionExpiry > contextExpiry)
    add(
      findings,
      'validity_window_invalid',
      '$.context.validityWindow',
      'openedAt must precede expiry and rubric resolution cannot outlive context',
    );

  const criteria = [...activeCriteria, ...taskCriteria];
  const criteriaById = new Map(criteria.map(item => [item.criterionId, item]));
  const results = assessment.criterionResults || [];
  const resultIds = results.map(item => item.criterionId);
  if (!sameSet(resultIds, [...activeIds, ...taskIds]))
    add(
      findings,
      'criterion_result_coverage_invalid',
      '$.criterionResults',
      'one result is required for every active and task criterion',
    );
  for (const result of results) {
    const criterion = criteriaById.get(result.criterionId);
    if (!criterion) continue;
    if (result.kind !== criterion.kind)
      add(
        findings,
        'criterion_kind_mismatch',
        `$.criterionResults.${result.criterionId}`,
        'criterion result kind must match its declaration',
      );
    if (result.anchor === 'fails_mandatory' && criterion.kind !== 'mandatory')
      add(
        findings,
        'mandatory_failure_anchor_invalid',
        `$.criterionResults.${result.criterionId}`,
        'only mandatory criteria can use fails_mandatory',
      );
    if (
      COMPLETE_ANCHORS.has(result.anchor) &&
      EVIDENCE_RANK[result.evidenceLevel] < EVIDENCE_RANK[criterion.minimumEvidenceLevel]
    )
      add(
        findings,
        'criterion_evidence_below_floor',
        `$.criterionResults.${result.criterionId}`,
        'a complete anchor cannot be claimed below its evidence floor',
      );
    if (COMPLETE_ANCHORS.has(result.anchor) && result.evidenceRefs.length === 0)
      add(
        findings,
        'criterion_evidence_missing',
        `$.criterionResults.${result.criterionId}`,
        'a complete anchor requires evidence refs',
      );
  }

  const expectedDisposition = deriveDisposition(results, criteriaById);
  if (assessment.decision?.disposition !== expectedDisposition)
    add(
      findings,
      'decision_disposition_invalid',
      '$.decision.disposition',
      `derived disposition is ${expectedDisposition}`,
    );
  const allowedRoutes = profile.stageRoutes[assessment.stage] || [];
  if (!allowedRoutes.includes(assessment.decision?.recommendation))
    add(
      findings,
      'stage_route_invalid',
      '$.decision.recommendation',
      'recommendation is not allowed for the selected lifecycle stage',
    );
  if (expectedDisposition === 'blocked' && assessment.decision?.recommendation !== 'quarantine')
    add(
      findings,
      'blocked_route_invalid',
      '$.decision.recommendation',
      'blocked assessments must recommend quarantine',
    );
  if (
    expectedDisposition === 'require_context' &&
    !['request_context', 'continue_draft'].includes(assessment.decision?.recommendation)
  )
    add(
      findings,
      'require_context_route_invalid',
      '$.decision.recommendation',
      'incomplete evidence must request context or continue the draft',
    );
  if (
    expectedDisposition === 'eligible_report_only' &&
    ['request_context', 'quarantine', 'continue_draft'].includes(
      assessment.decision?.recommendation,
    )
  )
    add(
      findings,
      'eligible_route_invalid',
      '$.decision.recommendation',
      'eligible assessments require a stage-compatible candidate or no-change route',
    );

  const metricsById = new Map((metricCatalog.metrics || []).map(item => [item.metricId, item]));
  const observationIds = (assessment.observations || []).map(item => item.metricId);
  if (new Set(observationIds).size !== observationIds.length)
    add(
      findings,
      'observation_duplicate',
      '$.observations',
      'observation metric IDs must be unique',
    );
  for (const observation of assessment.observations || []) {
    const metric = metricsById.get(observation.metricId);
    if (!metric)
      add(
        findings,
        'observation_metric_unknown',
        `$.observations.${observation.metricId}`,
        'observation must use a catalog metric',
      );
    else if (metric.unit !== observation.unit)
      add(
        findings,
        'observation_unit_mismatch',
        `$.observations.${observation.metricId}`,
        'observation unit must match the catalog',
      );
    if (observation.status === 'unavailable') {
      if (
        observation.value !== null ||
        observation.numerator !== null ||
        observation.denominator !== null ||
        observation.evidenceRefs.length !== 0
      )
        add(
          findings,
          'unavailable_observation_invalid',
          `$.observations.${observation.metricId}`,
          'unavailable observations must have null values and no evidence refs',
        );
    } else if (observation.unit === 'ratio') {
      if (
        observation.denominator === null ||
        observation.denominator <= 0 ||
        observation.numerator === null ||
        observation.value === null ||
        Math.abs(observation.value - observation.numerator / observation.denominator) > EPSILON
      )
        add(
          findings,
          'ratio_observation_invalid',
          `$.observations.${observation.metricId}`,
          'observed ratios require a positive denominator and exact numerator/denominator value',
        );
      if (observation.evidenceRefs.length === 0)
        add(
          findings,
          'observed_evidence_missing',
          `$.observations.${observation.metricId}`,
          'observed metrics require evidence refs',
        );
    } else if (
      observation.value === null ||
      observation.value < 0 ||
      observation.numerator !== null ||
      observation.denominator !== null ||
      observation.evidenceRefs.length === 0
    )
      add(
        findings,
        'scalar_observation_invalid',
        `$.observations.${observation.metricId}`,
        'observed count, duration, or units require a non-negative value, null fraction fields, and evidence',
      );
  }

  if (['high', 'critical'].includes(assessment.context?.riskClass)) {
    const roleValues = Object.values(assessment.roles || {});
    if (new Set(roleValues).size !== roleValues.length)
      add(
        findings,
        'material_role_separation_invalid',
        '$.roles',
        'high and critical assessments require six distinct role refs',
      );
  }
  if (assessment.integrity?.digest !== computedDigest(assessment))
    add(
      findings,
      'integrity_digest_mismatch',
      '$.integrity.digest',
      'assessment digest does not match canonical content',
    );
  return findings;
}

function parseArgs(argv) {
  const args = { input: PATHS.example, pretty: false, checkAll: false };
  for (let index = 2; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = path.resolve(argv[++index]);
    else if (argv[index] === '--pretty') args.pretty = true;
    else if (argv[index] === '--check-all') args.checkAll = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv);
  const files = args.checkAll ? [PATHS.example] : [args.input];
  let failure = false;
  for (const file of files) {
    const findings = checkAssessment(readJson(file));
    if (findings.length === 0) {
      console.log(
        `${path.relative(REPO_ROOT, file)}: passed (report-only; no publication or use effect)`,
      );
      continue;
    }
    failure = true;
    if (args.pretty) {
      console.error(`${path.relative(REPO_ROOT, file)}:`);
      findings.forEach(finding =>
        console.error(`  ${finding.id} ${finding.path}: ${finding.message}`),
      );
    } else console.error(JSON.stringify({ file: path.relative(REPO_ROOT, file), findings }));
  }
  if (failure) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = {
  METRIC_CATALOG_REF,
  PATHS,
  PROFILE_REF,
  checkAssessment,
  computedDigest,
  deriveDisposition,
  sha256File,
};

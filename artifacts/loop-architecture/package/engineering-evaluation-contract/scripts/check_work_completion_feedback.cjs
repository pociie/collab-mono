#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const PROFILE_REF =
  'artifacts/loop-architecture/package/engineering-evaluation-contract/profiles/work-completion-feedback.profile.json';
const PATHS = Object.freeze({
  profile: path.join(REPO_ROOT, PROFILE_REF),
  profileSchema: path.join(PACKAGE_ROOT, 'schemas/work-completion-feedback-profile.schema.json'),
  recordSchema: path.join(PACKAGE_ROOT, 'schemas/work-completion-feedback.schema.json'),
  example: path.join(PACKAGE_ROOT, 'examples/work-completion-feedback.example.json'),
});

const EVIDENCE_RANK = Object.freeze({ E0: 0, E1: 1, E2: 2, E3: 3, E4: 4, E5: 5 });
const REQUIRED_KINDS = new Set(['mandatory', 'qualifying']);
const INCOMPLETE_ANCHORS = new Set(['unavailable', 'conflicting', 'partially_supported']);
const COMPLETE_ANCHORS = new Set(['supported', 'independently_verified']);
const PROHIBITED_AGGREGATE =
  /(^|_)(score|weighted_score|weightedscore|total_score|average|rank)(_|$)/i;
const PROHIBITED_SENSITIVE_KEY =
  /(^|_)(prompt|transcript|private_reasoning|chain_of_thought|credential|secret|runtime_handle)(_|$)/i;
const PROHIBITED_SENSITIVE_VALUE =
  /(^|:)(raw[-_ ]?prompt|prompt[-_ ]?body|raw[-_ ]?transcript|private[-_ ]?reasoning|chain[-_ ]?of[-_ ]?thought|credential|secret|runtime[-_ ]?handle)(:|$)/i;
const ABSOLUTE_LOCAL_PATH = /(^|\s)(?:\/Users\/|\/home\/|[A-Za-z]:\\)/;

const ROUTES_BY_KIND = Object.freeze({
  correction: new Set([
    'clarify_with_user',
    'correction_candidate',
    'work_reopen_candidate',
    'knowledge_change_candidate',
    'artifact_improvement_candidate',
    'quarantine',
  ]),
  defect: new Set([
    'correction_candidate',
    'work_reopen_candidate',
    'artifact_improvement_candidate',
    'quarantine',
  ]),
  requirement_clarification: new Set([
    'clarify_with_user',
    'work_reopen_candidate',
    'knowledge_change_candidate',
    'rubric_change_candidate',
    'successor_selection_candidate',
  ]),
  preference: new Set([
    'acknowledge_only',
    'clarify_with_user',
    'rubric_change_candidate',
    'no_change',
  ]),
  dissatisfaction: new Set([
    'acknowledge_only',
    'clarify_with_user',
    'correction_candidate',
    'artifact_improvement_candidate',
    'rubric_change_candidate',
    'no_change',
  ]),
  positive_outcome: new Set(['acknowledge_only', 'no_change']),
  risk: new Set([
    'correction_candidate',
    'work_reopen_candidate',
    'artifact_improvement_candidate',
    'quarantine',
  ]),
  knowledge_gap: new Set(['clarify_with_user', 'knowledge_change_candidate', 'no_change']),
  improvement_suggestion: new Set([
    'artifact_improvement_candidate',
    'knowledge_change_candidate',
    'rubric_change_candidate',
    'successor_selection_candidate',
    'no_change',
  ]),
});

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

function digestValue(value) {
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonical(value)))
    .digest('hex')}`;
}

function computedDigest(record) {
  const copy = structuredClone(record);
  if (copy.integrity) delete copy.integrity.digest;
  return digestValue(copy);
}

function computedContextDigest(context) {
  const copy = structuredClone(context);
  delete copy.contextDigest;
  return digestValue(copy);
}

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function add(findings, id, pathRef, message) {
  findings.push({ id, path: pathRef, message });
}

function sameSet(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right)) return false;
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  return (
    leftSet.size === left.length &&
    rightSet.size === right.length &&
    leftSet.size === rightSet.size &&
    [...leftSet].every(value => rightSet.has(value))
  );
}

function resolveRepoRef(ref) {
  const resolved = path.resolve(REPO_ROOT, ref);
  if (resolved !== REPO_ROOT && !resolved.startsWith(`${REPO_ROOT}${path.sep}`)) return null;
  return resolved;
}

function validateSchema(schemaPath, value, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(readJson(schemaPath));
  if (validate(value)) return [];
  return (validate.errors || []).map(error => ({
    id: `${label}_schema`,
    path: error.instancePath || '$',
    message: error.message,
  }));
}

function scanForbidden(value, pathRef, findings) {
  if (Array.isArray(value)) {
    value.forEach((child, index) => scanForbidden(child, `${pathRef}[${index}]`, findings));
    return;
  }
  if (typeof value === 'string') {
    if (PROHIBITED_SENSITIVE_VALUE.test(value) || ABSOLUTE_LOCAL_PATH.test(value))
      add(
        findings,
        'sensitive_value_prohibited',
        pathRef,
        'raw prompt/transcript/private-reasoning/secret/runtime-handle references and local absolute paths are prohibited',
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
        'aggregate score and ranking fields are prohibited',
      );
    if (PROHIBITED_SENSITIVE_KEY.test(normalized))
      add(
        findings,
        'sensitive_field_prohibited',
        `${pathRef}.${key}`,
        'prompt bodies, transcripts, private reasoning, secrets, and runtime handles are prohibited',
      );
    scanForbidden(child, `${pathRef}.${key}`, findings);
  }
}

function profileFindings(profile) {
  const findings = validateSchema(PATHS.profileSchema, profile, 'feedback_profile');
  scanForbidden(profile, '$', findings);
  const criterionIds = profile.criteria.map(criterion => criterion.criterionId);
  if (new Set(criterionIds).size !== criterionIds.length)
    add(
      findings,
      'duplicate_profile_criterion',
      '$.criteria',
      'profile criterion IDs must be unique',
    );
  const protectedMandatory = profile.criteria
    .filter(criterion => criterion.kind === 'mandatory' && criterion.protected)
    .map(criterion => criterion.criterionId);
  if (!sameSet(profile.protectedCriterionIds, protectedMandatory))
    add(
      findings,
      'protected_profile_union_mismatch',
      '$.protectedCriterionIds',
      'protected IDs must equal the protected mandatory criterion set',
    );
  for (const [index, criterion] of profile.criteria.entries())
    if (criterion.kind === 'mandatory' && !criterion.protected)
      add(
        findings,
        'mandatory_profile_criterion_unprotected',
        `$.criteria[${index}].protected`,
        'mandatory profile criteria must be protected',
      );
  return findings;
}

function expectedDisposition(record, criteria) {
  const resultById = new Map(record.criterionResults.map(result => [result.criterionId, result]));
  if (
    record.feedbackItems.some(item => item.privacyClass === 'prohibited') ||
    criteria.some(
      criterion =>
        criterion.kind === 'mandatory' &&
        resultById.get(criterion.criterionId)?.anchor === 'fails_mandatory',
    )
  )
    return 'blocked';
  if (
    criteria.some(
      criterion =>
        REQUIRED_KINDS.has(criterion.kind) &&
        (!resultById.has(criterion.criterionId) ||
          INCOMPLETE_ANCHORS.has(resultById.get(criterion.criterionId).anchor) ||
          resultById.get(criterion.criterionId).anchor === 'not_applicable' ||
          (COMPLETE_ANCHORS.has(resultById.get(criterion.criterionId).anchor) &&
            EVIDENCE_RANK[resultById.get(criterion.criterionId).evidenceLevel] <
              EVIDENCE_RANK[criterion.minimumEvidenceLevel])),
    )
  )
    return 'require_context';
  return 'eligible_report_only';
}

function recordFindings(record, profile = readJson(PATHS.profile)) {
  const findings = [
    ...validateSchema(PATHS.recordSchema, record, 'feedback_record'),
    ...profileFindings(profile),
  ];
  scanForbidden(record, '$', findings);

  if (record.rubricResolution?.profileRef !== PROFILE_REF)
    add(
      findings,
      'profile_ref_mismatch',
      '$.rubricResolution.profileRef',
      `profileRef must be ${PROFILE_REF}`,
    );
  const resolvedProfile = resolveRepoRef(record.rubricResolution?.profileRef || '');
  if (!resolvedProfile || !fs.existsSync(resolvedProfile))
    add(
      findings,
      'profile_ref_missing',
      '$.rubricResolution.profileRef',
      'profile ref is missing or outside the repository',
    );
  else if (record.rubricResolution.profileDigest !== sha256File(resolvedProfile))
    add(
      findings,
      'profile_digest_mismatch',
      '$.rubricResolution.profileDigest',
      'profile digest does not match the bound file',
    );

  const inheritedIds = profile.criteria.map(criterion => criterion.criterionId);
  if (!sameSet(record.rubricResolution?.inheritedCriterionIds, inheritedIds))
    add(
      findings,
      'inherited_criterion_set_mismatch',
      '$.rubricResolution.inheritedCriterionIds',
      'inherited criteria must exactly match the bound profile',
    );
  if (!sameSet(record.rubricResolution?.protectedUnionCriterionIds, profile.protectedCriterionIds))
    add(
      findings,
      'protected_union_weakened',
      '$.rubricResolution.protectedUnionCriterionIds',
      'resolved protected union must retain the exact profile protected set',
    );

  const feedbackItems = record.feedbackItems || [];
  const feedbackIds = feedbackItems.map(item => item.feedbackId);
  if (new Set(feedbackIds).size !== feedbackIds.length)
    add(findings, 'duplicate_feedback', '$.feedbackItems', 'feedback IDs must be unique');
  const feedbackById = new Map(feedbackItems.map(item => [item.feedbackId, item]));
  const outputBindings = record.completionContext?.outputBindings || [];
  const outputRefs = outputBindings.map(binding => binding.ref);
  if (new Set(outputRefs).size !== outputRefs.length)
    add(
      findings,
      'duplicate_output_binding',
      '$.completionContext.outputBindings',
      'output bindings must have unique refs',
    );
  const subjectPath = resolveRepoRef(record.completionContext?.subjectRef || '');
  if (!subjectPath || !fs.existsSync(subjectPath))
    add(
      findings,
      'completion_subject_missing',
      '$.completionContext.subjectRef',
      'completed subject is missing or outside the repository',
    );
  else if (record.completionContext.subjectDigest !== sha256File(subjectPath))
    add(
      findings,
      'completion_subject_digest_mismatch',
      '$.completionContext.subjectDigest',
      'completed subject digest does not match the bound file',
    );
  for (const [index, binding] of outputBindings.entries()) {
    const outputPath = resolveRepoRef(binding.ref);
    if (!outputPath || !fs.existsSync(outputPath))
      add(
        findings,
        'completion_output_missing',
        `$.completionContext.outputBindings[${index}].ref`,
        'completed output is missing or outside the repository',
      );
    else if (binding.digest !== sha256File(outputPath))
      add(
        findings,
        'completion_output_digest_mismatch',
        `$.completionContext.outputBindings[${index}].digest`,
        'completed output digest does not match the bound file',
      );
  }
  if (!sameSet(record.completionContext?.protectedCriterionRefs, profile.protectedCriterionIds))
    add(
      findings,
      'completion_protected_union_mismatch',
      '$.completionContext.protectedCriterionRefs',
      'completion context must retain the exact profile protected set',
    );
  if (!profile.applicableCompletionLevels.includes(record.completionContext?.completionLevel))
    add(
      findings,
      'completion_level_not_applicable',
      '$.completionContext.completionLevel',
      'completion level is not enabled by the bound feedback profile',
    );
  const outputByRef = new Map(outputBindings.map(binding => [binding.ref, binding]));
  const allowedTargets = new Set([record.completionContext?.subjectRef, ...outputRefs]);
  const feedbackExpiry = Date.parse(record.completionContext?.feedbackWindow?.expiresAt || '');
  const openedAt = Date.parse(record.completionContext?.feedbackWindow?.openedAt || '');
  if (Number.isFinite(feedbackExpiry) && Number.isFinite(openedAt) && openedAt >= feedbackExpiry)
    add(
      findings,
      'feedback_window_invalid',
      '$.completionContext.feedbackWindow',
      'feedback window must open before it expires',
    );
  for (const [index, item] of feedbackItems.entries()) {
    if (!allowedTargets.has(item.targetRef))
      add(
        findings,
        'feedback_target_unbound',
        `$.feedbackItems[${index}].targetRef`,
        'feedback target must be the exact completed subject or one declared output',
      );
    const expectedRevision =
      item.targetRef === record.completionContext?.subjectRef
        ? record.completionContext?.subjectRevision
        : outputByRef.get(item.targetRef)?.revision;
    if (item.targetRevision !== expectedRevision)
      add(
        findings,
        'feedback_revision_mismatch',
        `$.feedbackItems[${index}].targetRevision`,
        'feedback target revision must match the completion context revision',
      );
    if (item.environmentRef !== record.completionContext?.environmentRef)
      add(
        findings,
        'feedback_environment_mismatch',
        `$.feedbackItems[${index}].environmentRef`,
        'feedback environment must match the completion context',
      );
    if (!item.consumerRefs.every(ref => record.completionContext?.consumerRefs.includes(ref)))
      add(
        findings,
        'feedback_consumer_unbound',
        `$.feedbackItems[${index}].consumerRefs`,
        'feedback consumers must be declared by the completion context',
      );
    if (Number.isFinite(feedbackExpiry) && Date.parse(item.validUntil) > feedbackExpiry)
      add(
        findings,
        'feedback_validity_outside_window',
        `$.feedbackItems[${index}].validUntil`,
        'feedback validity cannot exceed the frozen feedback window',
      );
    if (item.privacyClass === 'prohibited')
      add(
        findings,
        'prohibited_feedback_not_durable',
        `$.feedbackItems[${index}].privacyClass`,
        'prohibited feedback content cannot enter a durable assessment',
      );
  }

  const taskCriteria = record.rubricResolution?.taskCriteria || [];
  const taskIds = taskCriteria.map(criterion => criterion.criterionId);
  if (new Set(taskIds).size !== taskIds.length)
    add(
      findings,
      'duplicate_task_criterion',
      '$.rubricResolution.taskCriteria',
      'task criterion IDs must be unique',
    );
  const resolutionExpiry = Date.parse(record.rubricResolution?.resolutionExpiresAt || '');
  if (Number.isFinite(feedbackExpiry) && resolutionExpiry > feedbackExpiry)
    add(
      findings,
      'rubric_resolution_outside_window',
      '$.rubricResolution.resolutionExpiresAt',
      'task rubric resolution cannot outlive the feedback window',
    );
  for (const [index, criterion] of taskCriteria.entries()) {
    if (inheritedIds.includes(criterion.criterionId))
      add(
        findings,
        'task_criterion_collision',
        `$.rubricResolution.taskCriteria[${index}].criterionId`,
        'task criterion cannot replace an inherited criterion',
      );
    if (!criterion.sourceFeedbackRefs.every(ref => feedbackById.has(ref)))
      add(
        findings,
        'task_criterion_source_missing',
        `$.rubricResolution.taskCriteria[${index}].sourceFeedbackRefs`,
        'task criterion must cite feedback in this assessment',
      );
    const expiry = Date.parse(criterion.expiresAt);
    if (expiry > resolutionExpiry || (Number.isFinite(feedbackExpiry) && expiry > feedbackExpiry))
      add(
        findings,
        'task_criterion_expiry_invalid',
        `$.rubricResolution.taskCriteria[${index}].expiresAt`,
        'task criterion cannot outlive its resolution or feedback window',
      );
  }

  const allCriteria = [...profile.criteria, ...taskCriteria];
  const expectedCriterionIds = allCriteria.map(criterion => criterion.criterionId);
  const results = record.criterionResults || [];
  const resultIds = results.map(result => result.criterionId);
  if (!sameSet(resultIds, expectedCriterionIds))
    add(
      findings,
      'criterion_result_set_mismatch',
      '$.criterionResults',
      'criterion results must cover the exact resolved rubric once',
    );
  const criterionById = new Map(allCriteria.map(criterion => [criterion.criterionId, criterion]));
  for (const [index, result] of results.entries()) {
    const criterion = criterionById.get(result.criterionId);
    if (!criterion) continue;
    if (result.kind !== criterion.kind)
      add(
        findings,
        'criterion_kind_mismatch',
        `$.criterionResults[${index}].kind`,
        'result kind must match the resolved criterion kind',
      );
    if (REQUIRED_KINDS.has(criterion.kind) && result.anchor === 'not_applicable')
      add(
        findings,
        'required_criterion_not_applicable',
        `$.criterionResults[${index}].anchor`,
        'mandatory and qualifying criteria cannot be marked not applicable',
      );
    if (result.anchor === 'fails_mandatory' && criterion.kind !== 'mandatory')
      add(
        findings,
        'nonmandatory_failure_anchor',
        `$.criterionResults[${index}].anchor`,
        'fails_mandatory is valid only for a mandatory criterion',
      );
    if (
      COMPLETE_ANCHORS.has(result.anchor) &&
      EVIDENCE_RANK[result.evidenceLevel] < EVIDENCE_RANK[criterion.minimumEvidenceLevel]
    )
      add(
        findings,
        'criterion_evidence_floor',
        `$.criterionResults[${index}].evidenceLevel`,
        'supported result does not meet its criterion evidence floor',
      );
  }

  const routes = record.feedbackRoutes || [];
  const routeIds = routes.map(route => route.feedbackId);
  if (!sameSet(routeIds, feedbackIds))
    add(
      findings,
      'feedback_route_set_mismatch',
      '$.feedbackRoutes',
      'every feedback item must have exactly one route',
    );
  for (const [index, route] of routes.entries()) {
    const item = feedbackById.get(route.feedbackId);
    if (item && !ROUTES_BY_KIND[item.kind].has(route.route))
      add(
        findings,
        'feedback_route_incompatible',
        `$.feedbackRoutes[${index}].route`,
        `route ${route.route} is not compatible with feedback kind ${item.kind}`,
      );
  }

  const materialReviewRequired = feedbackItems.some(item =>
    ['high', 'critical'].includes(item.materiality),
  );
  const roles = record.roles || {};
  const materialRoles = [
    roles.feedbackAssessorRef,
    roles.independentValidatorRef,
    roles.decisionOwnerRef,
    roles.effectOwnerRef,
  ];
  if (materialReviewRequired && new Set(materialRoles).size !== materialRoles.length)
    add(
      findings,
      'material_role_separation',
      '$.roles',
      'material feedback requires distinct assessor, independent validator, decision owner, and effect owner',
    );

  if (record.completionContext?.contextDigest !== computedContextDigest(record.completionContext))
    add(
      findings,
      'completion_context_digest_mismatch',
      '$.completionContext.contextDigest',
      'completion context digest does not match its canonical content',
    );
  const disposition = expectedDisposition(record, allCriteria);
  if (record.decision?.disposition !== disposition)
    add(
      findings,
      'derived_disposition_mismatch',
      '$.decision.disposition',
      `decision must be ${disposition} for the current required criteria and privacy state`,
    );
  if (record.integrity?.digest !== computedDigest(record))
    add(
      findings,
      'integrity_digest_mismatch',
      '$.integrity.digest',
      'canonical integrity digest does not match content',
    );
  return findings;
}

function parseArgs(argv) {
  const args = { input: null, pretty: false, checkAll: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else if (argv[index] === '--check-all') args.checkAll = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  return args;
}

function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const inputPath = args.checkAll
    ? PATHS.example
    : path.resolve(process.cwd(), args.input || PATHS.example);
  const profile = readJson(PATHS.profile);
  const findings = recordFindings(readJson(inputPath), profile);
  const report = {
    kind: 'work-completion-feedback-check-report/v1',
    input: path.relative(REPO_ROOT, inputPath),
    valid: findings.length === 0,
    findings,
  };
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  if (findings.length) process.exitCode = 1;
  return report;
}

if (require.main === module) run();

module.exports = {
  PATHS,
  REPO_ROOT,
  PROFILE_REF,
  readJson,
  computedDigest,
  computedContextDigest,
  sha256File,
  profileFindings,
  expectedDisposition,
  recordFindings,
  run,
};

#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const root = path.resolve(here, '../../../../..');

const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const refFile = ref => String(ref).split('#', 1)[0];
const isPathRef = ref =>
  typeof ref === 'string' && (ref.startsWith('artifacts/') || ref.startsWith('.collab/'));

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, stableValue(value[key])]),
  );
}

export function canonicalDigest(value, omitSelfDigest = true) {
  const copy = structuredClone(value);
  if (omitSelfDigest && copy?.integrity?.digest) delete copy.integrity.digest;
  const body = JSON.stringify(stableValue(copy));
  return `sha256:${crypto.createHash('sha256').update(body).digest('hex')}`;
}

export function digestPath(file) {
  const body = fs.readFileSync(file);
  if (path.extname(file) === '.json') return canonicalDigest(JSON.parse(body.toString('utf8')));
  return `sha256:${crypto.createHash('sha256').update(body).digest('hex')}`;
}

function schemaIssues(schemaName, value, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(path.join(owner, 'schemas', schemaName)));
  if (validate(value)) return [];
  return (validate.errors || []).map(
    error => `${label}:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function duplicates(items) {
  const seen = new Set();
  const repeated = new Set();
  for (const item of items) (seen.has(item) ? repeated : seen).add(item);
  return [...repeated];
}

function checkSelfDigest(record, label, issues) {
  if (record?.integrity?.digest !== canonicalDigest(record)) issues.push(`${label}:integrity-digest`);
}

function resolveRef(ref) {
  return path.join(root, refFile(ref));
}

function checkPathDigest(ref, expected, label, issues) {
  if (!isPathRef(ref)) return;
  const file = resolveRef(ref);
  if (!fs.existsSync(file)) {
    issues.push(`${label}:missing-ref:${ref}`);
    return;
  }
  if (digestPath(file) !== expected) issues.push(`${label}:digest-mismatch:${ref}`);
}

function checkDefinition(definition, policy, issues) {
  for (const [label, values] of [
    ['construct', definition.constructs?.map(item => item.id) || []],
    ['scale', definition.scales?.map(item => item.id) || []],
    ['criterion', definition.criteria?.map(item => item.id) || []],
    ['aggregation', definition.aggregationMechanisms?.map(item => item.id) || []],
  ]) {
    for (const id of duplicates(values)) issues.push(`definition:duplicate-${label}:${id}`);
  }

  if (JSON.stringify(definition.criterionOrder) !== JSON.stringify(policy.criterionOrder))
    issues.push('definition:criterion-order-policy-drift');

  const constructIds = new Set((definition.constructs || []).map(item => item.id));
  const scales = new Map((definition.scales || []).map(item => [item.id, item]));
  const kindRank = new Map(policy.criterionOrder.map((kind, index) => [kind, index]));
  let previousRank = -1;
  for (const criterion of definition.criteria || []) {
    if (!constructIds.has(criterion.constructId))
      issues.push(`definition:unknown-construct:${criterion.id}`);
    if (criterion.scaleRef !== null && !scales.has(criterion.scaleRef))
      issues.push(`definition:unknown-scale:${criterion.id}`);
    const rank = kindRank.get(criterion.kind);
    if (rank < previousRank) issues.push(`definition:criterion-kind-order:${criterion.id}`);
    previousRank = Math.max(previousRank, rank ?? previousRank);
    if (policy.protectedCriterionKinds.includes(criterion.kind) && criterion.scoreContributionPolicy !== 'prohibited')
      issues.push(`definition:protected-score-policy:${criterion.id}`);
    if (criterion.kind === 'observational') {
      if (criterion.scoreContributionPolicy !== 'zero_only')
        issues.push(`definition:observational-score-policy:${criterion.id}`);
      if (criterion.scaleRef !== null) issues.push(`definition:observational-scale:${criterion.id}`);
    }
  }
  for (const scale of definition.scales || []) {
    for (const value of duplicates((scale.anchors || []).map(anchor => JSON.stringify(anchor.value))))
      issues.push(`definition:duplicate-anchor:${scale.id}:${value}`);
  }
  for (const mechanism of definition.aggregationMechanisms || []) {
    if ((mechanism.eligibleCriterionKinds || []).some(kind => kind !== 'comparative'))
      issues.push(`definition:aggregation-noncomparative:${mechanism.id}`);
    if (mechanism.type !== 'none' && !mechanism.requiresProtectedEligibility)
      issues.push(`definition:aggregation-unprotected:${mechanism.id}`);
  }
}

function checkProfile(definition, profile, policy, issues) {
  if (profile.definitionBinding.rubricId !== definition.rubricId)
    issues.push('profile:definition-rubric-id');
  if (profile.definitionBinding.revision !== definition.revision)
    issues.push('profile:definition-revision');
  if (profile.definitionBinding.digest !== definition.integrity.digest)
    issues.push('profile:definition-digest');

  const layerRank = new Map(policy.profileLayerOrder.map((layer, index) => [layer, index]));
  let previous = -1;
  const layerNames = [];
  const criterionMap = new Map((definition.criteria || []).map(item => [item.id, item]));
  for (const layer of profile.layers || []) {
    layerNames.push(layer.layer);
    const rank = layerRank.get(layer.layer);
    if (rank === undefined || rank <= previous) issues.push(`profile:layer-order:${layer.layer}`);
    previous = rank ?? previous;
    for (const action of layer.actions || []) {
      if (!criterionMap.has(action.criterionId))
        issues.push(`profile:layer-unknown-criterion:${action.criterionId}`);
      if (action.parentCriterionId !== null && !criterionMap.has(action.parentCriterionId))
        issues.push(`profile:layer-unknown-parent:${action.parentCriterionId}`);
    }
  }
  if (layerNames[0] !== 'universal') issues.push('profile:universal-layer-first');
  for (const layer of duplicates(layerNames)) issues.push(`profile:duplicate-layer:${layer}`);

  const settings = new Map();
  for (const setting of profile.criterionSettings || []) {
    if (settings.has(setting.criterionId)) issues.push(`profile:duplicate-setting:${setting.criterionId}`);
    settings.set(setting.criterionId, setting);
    const criterion = criterionMap.get(setting.criterionId);
    if (!criterion) {
      issues.push(`profile:unknown-setting:${setting.criterionId}`);
      continue;
    }
    if (setting.kind !== criterion.kind) issues.push(`profile:kind-drift:${setting.criterionId}`);
    if (setting.scaleRef !== criterion.scaleRef) issues.push(`profile:scale-drift:${setting.criterionId}`);
    if (policy.protectedCriterionKinds.includes(setting.kind) && setting.weight !== null)
      issues.push(`profile:protected-weight:${setting.criterionId}`);
    if (setting.kind === 'observational' && setting.weight !== null)
      issues.push(`profile:observational-weight:${setting.criterionId}`);
  }
  for (const criterion of definition.criteria || [])
    if (!settings.has(criterion.id)) issues.push(`profile:missing-setting:${criterion.id}`);

  const mechanism = (definition.aggregationMechanisms || []).find(
    item => item.id === profile.aggregationBinding?.mechanismId,
  );
  if (!mechanism) issues.push('profile:unknown-aggregation-mechanism');
  else if (mechanism.type !== profile.aggregationBinding.mechanismType)
    issues.push('profile:aggregation-type-drift');
  if (!profile.aggregationBinding.protectedEligibilityRequired)
    issues.push('profile:aggregation-without-protected-eligibility');

  const activeComparative = [...settings.values()].filter(
    item => item.active && item.kind === 'comparative',
  );
  if (profile.aggregationBinding.mechanismType === 'weighted_sum_after_eligibility') {
    const weights = activeComparative.map(item => item.weight);
    if (weights.some(weight => !Number.isFinite(weight))) issues.push('profile:comparative-weight-missing');
    const total = weights.reduce((sum, weight) => sum + (weight || 0), 0);
    if (profile.aggregationBinding.weightTotal === null || Math.abs(total - profile.aggregationBinding.weightTotal) > 1e-9)
      issues.push('profile:weight-total');
  }
  const scaleMap = new Map((definition.scales || []).map(item => [item.id, item]));
  const transformations = new Map(
    (profile.aggregationBinding.scaleTransformations || []).map(item => [item.scaleRef, item]),
  );
  for (const setting of activeComparative) {
    const scale = scaleMap.get(setting.scaleRef);
    if (scale?.measurementLevel === 'ordinal') {
      const transformation = transformations.get(setting.scaleRef);
      if (!transformation || transformation.contextBound !== true || !transformation.limitation)
        issues.push(`profile:ordinal-transformation:${setting.criterionId}`);
    }
  }
  const comparativeIds = new Set(activeComparative.map(item => item.criterionId));
  for (const id of profile.aggregationBinding.tieBreakOrder || [])
    if (!comparativeIds.has(id)) issues.push(`profile:tie-break-noncomparative:${id}`);

  const policyRoles = new Set(policy.roleClasses);
  const requiredRoles = new Set(profile.rolePolicy.requiredRoleClasses || []);
  for (const role of requiredRoles)
    if (!policyRoles.has(role)) issues.push(`profile:unknown-role-class:${role}`);
  if (!requiredRoles.has(profile.rolePolicy.singleWriterRole)) issues.push('profile:single-writer-not-required');
  for (const [left, right] of profile.rolePolicy.requiredIndependentRolePairs || []) {
    if (left === right || !requiredRoles.has(left) || !requiredRoles.has(right))
      issues.push(`profile:invalid-independent-pair:${left}:${right}`);
  }
  if (!profile.rolePolicy.acceptanceOwnerExternal || !profile.rolePolicy.effectOwnerExternal)
    issues.push('profile:authority-owner-not-external');

  for (const id of profile.personalization.targetCriterionIds || [])
    if (criterionMap.get(id)?.kind !== 'comparative')
      issues.push(`profile:personalization-protected-or-unknown:${id}`);
  if (!profile.personalization.protectedCriteriaExcluded)
    issues.push('profile:personalization-protected-floor');

  for (const [id, budget] of Object.entries(profile.operationalBounds || {})) {
    if (!budget || typeof budget !== 'object' || !('minimum' in budget)) continue;
    if (budget.minimum !== null && budget.maximum !== null && budget.minimum > budget.maximum)
      issues.push(`profile:budget-range:${id}`);
  }
}

function checkOperation(definition, profile, operation, policy, issues) {
  const bindingExpectations = [
    ['policy', operation.policyBinding, policy.revision, canonicalDigest(policy, false)],
    ['definition', operation.definitionBinding, definition.revision, definition.integrity.digest],
    ['profile', operation.profileBinding, profile.revision, profile.integrity.digest],
  ];
  for (const [label, binding, revision, digest] of bindingExpectations) {
    if (binding.revision !== revision) issues.push(`operation:${label}-revision`);
    if (binding.digest !== digest) issues.push(`operation:${label}-digest`);
  }

  if (operation.freeze.freezeState === 'retrospective_reconstruction') {
    if (operation.freeze.beforeAssessment) issues.push('operation:retrospective-before-assessment');
    if (operation.assessment.state === 'complete') issues.push('operation:retrospective-complete-claim');
    if (operation.assessment.disposition !== 'observed_report_only')
      issues.push('operation:retrospective-disposition');
  }
  if (operation.freeze.freezeState === 'contemporaneous_before_assessment' && !operation.freeze.beforeAssessment)
    issues.push('operation:contemporaneous-freeze-order');

  const evidence = operation.evidenceSnapshot;
  if (
    evidence.admittedUnitCount + evidence.rejectedUnitCount + evidence.conflictingUnitCount + evidence.unavailableUnitCount !==
    evidence.inspectedUnitCount
  ) issues.push('operation:evidence-count-reduction');
  if (evidence.duplicateUnitCount > evidence.rejectedUnitCount)
    issues.push('operation:duplicate-count-exceeds-rejected');
  if (evidence.sampling.achievedCount !== evidence.inspectedUnitCount)
    issues.push('operation:sampling-achieved-count');
  if (evidence.subjectCount > evidence.populationCount) issues.push('operation:subject-population-count');
  if (Date.parse(evidence.observedAt) >= Date.parse(evidence.validUntil))
    issues.push('operation:evidence-validity-window');

  const nodes = [];
  for (const [group, expected] of [
    ['entities', 'entity'], ['activities', 'activity'], ['agents', 'agent'],
  ]) {
    for (const node of evidence.provenance[group] || []) {
      nodes.push(node);
      if (node.type !== expected) issues.push(`operation:provenance-node-type:${node.id}`);
    }
  }
  const nodeIds = nodes.map(item => item.id);
  for (const id of duplicates(nodeIds)) issues.push(`operation:duplicate-provenance-node:${id}`);
  const nodeSet = new Set(nodeIds);
  const nodeType = new Map(nodes.map(item => [item.id, item.type]));
  const relationTypes = {
    used: ['activity', 'entity'],
    was_generated_by: ['entity', 'activity'],
    was_derived_from: ['entity', 'entity'],
    was_associated_with: ['activity', 'agent'],
    was_attributed_to: ['entity', 'agent'],
    acted_on_behalf_of: ['agent', 'agent'],
  };
  for (const relation of evidence.provenance.relations || []) {
    if (!nodeSet.has(relation.fromId)) issues.push(`operation:provenance-from:${relation.fromId}`);
    if (!nodeSet.has(relation.toId)) issues.push(`operation:provenance-to:${relation.toId}`);
    const expected = relationTypes[relation.type];
    if (expected && (nodeType.get(relation.fromId) !== expected[0] || nodeType.get(relation.toId) !== expected[1]))
      issues.push(`operation:provenance-relation-type:${relation.type}:${relation.fromId}:${relation.toId}`);
  }

  const assignments = new Map();
  for (const assignment of operation.roleAssignments || []) {
    if (assignments.has(assignment.roleClass)) issues.push(`operation:duplicate-role:${assignment.roleClass}`);
    assignments.set(assignment.roleClass, assignment);
  }
  for (const role of profile.rolePolicy.requiredRoleClasses || [])
    if (!assignments.has(role)) issues.push(`operation:missing-role:${role}`);
  for (const [left, right] of profile.rolePolicy.requiredIndependentRolePairs || []) {
    const leftAssignment = assignments.get(left);
    const rightAssignment = assignments.get(right);
    if (!leftAssignment || !rightAssignment) continue;
    if (leftAssignment.principalRef === rightAssignment.principalRef)
      issues.push(`operation:principal-independence:${left}:${right}`);
    if (!(leftAssignment.independentFromRoleClasses || []).includes(right) || !(rightAssignment.independentFromRoleClasses || []).includes(left))
      issues.push(`operation:undeclared-mutual-independence:${left}:${right}`);
  }

  const stages = (operation.stageReceipts || []).map(item => item.stage);
  if (JSON.stringify(stages) !== JSON.stringify(policy.operationStageOrder))
    issues.push('operation:stage-order-or-coverage');

  const definitionCriteria = new Map((definition.criteria || []).map(item => [item.id, item]));
  const activeSettings = (profile.criterionSettings || []).filter(item => item.active);
  const coverage = new Map();
  for (const item of operation.assessment.criterionCoverage || []) {
    if (coverage.has(item.criterionId)) issues.push(`operation:duplicate-coverage:${item.criterionId}`);
    coverage.set(item.criterionId, item);
    const criterion = definitionCriteria.get(item.criterionId);
    if (!criterion || criterion.kind !== item.kind) issues.push(`operation:coverage-kind:${item.criterionId}`);
    if (item.availableCount + item.unavailableCount + item.conflictingCount + item.notApplicableCount !== item.subjectCount)
      issues.push(`operation:coverage-reduction:${item.criterionId}`);
  }
  for (const setting of activeSettings)
    if (!coverage.has(setting.criterionId)) issues.push(`operation:missing-coverage:${setting.criterionId}`);
  if (coverage.size !== activeSettings.length) issues.push('operation:coverage-active-set');

  if (operation.assessment.protectedEligibility !== 'eligible' && operation.assessment.comparisonPerformed)
    issues.push('operation:comparison-before-eligibility');
  if (operation.assessment.comparisonPerformed && operation.assessment.aggregationMechanismId !== profile.aggregationBinding.mechanismId)
    issues.push('operation:aggregation-binding');
  const scorePair = [operation.assessment.scoreProjectionRef, operation.assessment.scoreProjectionDigest];
  if ((scorePair[0] === null) !== (scorePair[1] === null)) issues.push('operation:score-projection-pair');

  const metrics = new Map();
  for (const metric of operation.observation.metrics || []) {
    if (metrics.has(metric.metricId)) issues.push(`operation:duplicate-metric:${metric.metricId}`);
    metrics.set(metric.metricId, metric);
    if (metric.status === 'observed' && metric.value === null)
      issues.push(`operation:observed-metric-null:${metric.metricId}`);
    if (metric.status !== 'observed' && metric.value !== null)
      issues.push(`operation:unavailable-metric-valued:${metric.metricId}`);
    if (metric.status === 'observed' && metric.unit === 'ratio') {
      if (!(metric.denominator > 0) || metric.numerator === null)
        issues.push(`operation:ratio-denominator:${metric.metricId}`);
      else if (Math.abs(metric.value - metric.numerator / metric.denominator) > 1e-9)
        issues.push(`operation:ratio-arithmetic:${metric.metricId}`);
    }
  }
  for (const metricId of policy.requiredOperationMetricIds)
    if (!metrics.has(metricId)) issues.push(`operation:missing-metric:${metricId}`);
  if (metrics.size !== policy.requiredOperationMetricIds.length)
    issues.push('operation:metric-catalog-drift');
  for (const id of ['rubric.outcome.false_allow', 'rubric.outcome.false_block']) {
    if (
      metrics.get(id)?.status === 'observed' &&
      (operation.observation.acceptedOutcomeJoin !== 'complete' || !operation.observation.independentlyLabeledOutcomePopulation)
    ) issues.push(`operation:outcome-claim-ceiling:${id}`);
  }

  const allowedNext = policy.lifecycleTransitions[operation.lifecycle.previousState] || [];
  if (!allowedNext.includes(operation.lifecycle.currentState))
    issues.push('operation:lifecycle-transition');
}

function checkLineage(definition, profile, operation, lineage, operationRef, issues) {
  if (lineage.rubricId !== definition.rubricId) issues.push('lineage:rubric-id');
  const events = lineage.events || [];
  const ids = events.map(item => item.eventId);
  for (const id of duplicates(ids)) issues.push(`lineage:duplicate-event:${id}`);
  const seen = new Set();
  for (const [index, event] of events.entries()) {
    if (event.sequence !== index + 1) issues.push(`lineage:sequence:${event.eventId}`);
    if (index > 0 && event.priorRevision !== events[index - 1].nextRevision)
      issues.push(`lineage:revision-chain:${event.eventId}`);
    for (const superseded of event.supersedesEventIds || [])
      if (!seen.has(superseded)) issues.push(`lineage:forward-supersession:${event.eventId}:${superseded}`);
    seen.add(event.eventId);
  }
  const bindings = lineage.currentBindings;
  if (bindings.definitionRevision !== definition.revision || bindings.definitionDigest !== definition.integrity.digest)
    issues.push('lineage:definition-binding');
  if (bindings.profileRevision !== profile.revision || bindings.profileDigest !== profile.integrity.digest)
    issues.push('lineage:profile-binding');
  if (operationRef && !bindings.operationRefs.includes(operationRef))
    issues.push('lineage:operation-binding');
}

export function checkRubricManagement({ definition, profile, operation, lineage, policy, operationRef = null, checkRefs = true, verifyDigests = true }) {
  const issues = [
    ...schemaIssues('rubric-definition.schema.json', definition, 'definition'),
    ...schemaIssues('rubric-profile.schema.json', profile, 'profile'),
    ...schemaIssues('rubric-operation.schema.json', operation, 'operation'),
    ...schemaIssues('rubric-lineage.schema.json', lineage, 'lineage'),
  ];

  checkDefinition(definition, policy, issues);
  checkProfile(definition, profile, policy, issues);
  checkOperation(definition, profile, operation, policy, issues);
  checkLineage(definition, profile, operation, lineage, operationRef, issues);

  if (verifyDigests) {
    checkSelfDigest(definition, 'definition', issues);
    checkSelfDigest(profile, 'profile', issues);
    checkSelfDigest(operation, 'operation', issues);
    checkSelfDigest(lineage, 'lineage', issues);
  }

  if (checkRefs && verifyDigests) {
    for (const layer of profile.layers || [])
      checkPathDigest(layer.sourceRef, layer.sourceDigest, `profile-layer:${layer.layer}`, issues);
    checkPathDigest(operation.policyBinding.ref, operation.policyBinding.digest, 'operation-policy', issues);
    checkPathDigest(operation.definitionBinding.ref, operation.definitionBinding.digest, 'operation-definition', issues);
    checkPathDigest(operation.profileBinding.ref, operation.profileBinding.digest, 'operation-profile', issues);
    checkPathDigest(operation.context.subjectRef, operation.context.subjectDigest, 'operation-subject', issues);
    checkPathDigest(operation.evidenceSnapshot.ref, operation.evidenceSnapshot.digest, 'operation-evidence', issues);
    for (const ref of operation.freeze.bindingRefs || []) {
      if (!isPathRef(ref)) continue;
      const file = resolveRef(ref);
      if (!fs.existsSync(file)) issues.push(`operation-freeze:missing-ref:${ref}`);
      else if (!operation.freeze.bindingDigests.includes(digestPath(file)))
        issues.push(`operation-freeze:missing-digest:${ref}`);
    }
    for (const node of [
      ...(operation.evidenceSnapshot.provenance.entities || []),
      ...(operation.evidenceSnapshot.provenance.activities || []),
      ...(operation.evidenceSnapshot.provenance.agents || []),
    ]) checkPathDigest(node.ref, node.digest, `provenance:${node.id}`, issues);
    for (const assignment of operation.roleAssignments || [])
      checkPathDigest(assignment.principalRef, assignment.principalDigest, `role:${assignment.roleClass}`, issues);
    checkPathDigest(operation.assessment.resultRef, operation.assessment.resultDigest, 'operation-result', issues);
    if (operation.assessment.scoreProjectionRef)
      checkPathDigest(operation.assessment.scoreProjectionRef, operation.assessment.scoreProjectionDigest, 'operation-score', issues);
    checkPathDigest(lineage.currentBindings.definitionRef, lineage.currentBindings.definitionDigest, 'lineage-definition', issues);
    checkPathDigest(lineage.currentBindings.profileRef, lineage.currentBindings.profileDigest, 'lineage-profile', issues);
    for (const ref of lineage.currentBindings.operationRefs || []) {
      if (!isPathRef(ref) || !fs.existsSync(resolveRef(ref))) issues.push(`lineage:missing-operation-ref:${ref}`);
    }
  }

  return [...new Set(issues)].sort();
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index < 0 ? fallback : process.argv[index + 1];
}

export function runCli() {
  const paths = {
    definition: path.resolve(argValue('--definition', path.join(root, 'artifacts/agent-loop/work/cafe-study-visual-evidence/rubrics/cafe-study-visual.definition.json'))),
    profile: path.resolve(argValue('--profile', path.join(root, 'artifacts/agent-loop/work/cafe-study-visual-evidence/profiles/cafe-study-visual.profile.json'))),
    operation: path.resolve(argValue('--operation', path.join(root, '.collab/artifacts/cafe-study-report-naver-map-2026-09-04/rubric-operation.json'))),
    lineage: path.resolve(argValue('--lineage', path.join(root, 'artifacts/agent-loop/work/cafe-study-visual-evidence/examples/cafe-study-rubric-lineage.example.json'))),
    policy: path.resolve(argValue('--policy', path.join(owner, 'policy/rubric-management.policy.json'))),
  };
  if (process.argv.includes('--print-digests')) {
    console.log(JSON.stringify(Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, digestPath(file)])), null, 2));
    return;
  }
  const records = Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, load(file)]));
  const issues = checkRubricManagement({
    ...records,
    operationRef: path.relative(root, paths.operation),
    checkRefs: !process.argv.includes('--skip-ref-check'),
    verifyDigests: !process.argv.includes('--skip-digest-check'),
  });
  const result = {
    kind: 'rubric-management-check/v1',
    valid: issues.length === 0,
    authorityEffect: 'none',
    inputs: Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, path.relative(root, file)])),
    issues,
  };
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (issues.length) console.error(issues.join('\n'));
  else console.log('Rubric management check passed');
  process.exitCode = issues.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runCli();

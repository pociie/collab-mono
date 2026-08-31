#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const root = process.cwd();
const gateSetRef =
  'artifacts/gates/requirement-realization/functional-requirement-realization/gate-set.json';
const bindingRef =
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/gate-bindings.json';
const workflowRef =
  'artifacts/workflows/requirement-realization/functional-requirement-realization/workflow.json';
const expectedIds = [
  'gate:requirement_admission',
  'gate:scope_owner_authority',
  'gate:reuse_resolution',
  'gate:responsibility_boundary',
  'gate:contract_completeness',
  'gate:deterministic_validation',
  'gate:independent_review',
  'gate:authority_acceptance',
  'gate:integration_activation',
  'gate:postcondition_settlement',
  'gate:improvement_disposition',
];
const states = [
  'unresolved',
  'open',
  'closed',
  'held',
  'routed_to_hitl',
  'expired',
  'unavailable',
  'not_applicable',
];
const readJson = ref => JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !value.split('/').includes('..');

function expectedGateRef(id) {
  return `artifacts/gates/requirement-realization/${id
    .split(':')
    .at(-1)
    .replaceAll('_', '-')}/gate.json`;
}

function checkGateDefinition(definition, ref) {
  const issues = [];
  if (definition.kind !== 'gate-definition/v1' || definition.schemaVersion !== 1)
    issues.push(`definition_identity:${ref}`);
  if (definition.status !== 'report_only' || definition.authorityEffect !== 'none')
    issues.push(`definition_authority:${definition.id || ref}`);
  if (ref !== expectedGateRef(definition.id || 'gate:unknown'))
    issues.push(`definition_path:${definition.id || ref}`);
  if (JSON.stringify(definition.normalizedStates) !== JSON.stringify(states))
    issues.push(`definition_states:${definition.id}`);
  for (const field of [
    'baseContractRef',
    'subjectClass',
    'evaluatorRef',
    'policyRef',
    'lifetime',
    'failurePolicy',
    'exceptionPolicyRef',
    'requiredAuthorityClass',
  ])
    if (typeof definition[field] !== 'string' || !definition[field])
      issues.push(`definition_field:${definition.id}:${field}`);
  if (!Array.isArray(definition.invalidationTriggers) || !definition.invalidationTriggers.length)
    issues.push(`definition_invalidation:${definition.id}`);
  return issues;
}

function checkGateSet(record) {
  const issues = [];
  const allowed = new Set(['kind', 'schemaVersion', 'status', 'authorityEffect', 'gateRefs']);
  if (record.kind !== 'gate-set/v1' || record.schemaVersion !== 1) issues.push('gate_set_identity');
  if (record.status !== 'report_only' || record.authorityEffect !== 'none')
    issues.push('gate_set_authority');
  for (const key of Object.keys(record))
    if (!allowed.has(key)) issues.push(`gate_set_embeds_semantics:${key}`);
  if (!Array.isArray(record.gateRefs) || !record.gateRefs.length) issues.push('gate_set_empty');
  if (new Set(record.gateRefs || []).size !== (record.gateRefs || []).length)
    issues.push('gate_set_duplicate_ref');
  const definitions = new Map();
  for (const ref of record.gateRefs || []) {
    if (!portable(ref) || !fs.existsSync(path.join(root, ref))) {
      issues.push(`gate_set_missing_ref:${ref}`);
      continue;
    }
    const definition = readJson(ref);
    if (definitions.has(definition.id)) issues.push(`duplicate_definition:${definition.id}`);
    definitions.set(definition.id, { definition, ref });
    issues.push(...checkGateDefinition(definition, ref));
  }
  const ids = [...definitions.keys()].sort();
  if (JSON.stringify(ids) !== JSON.stringify([...expectedIds].sort()))
    issues.push('definition_coverage');
  return { definitions, issues };
}

function checkLoopBindings(record, loop, definitionIds) {
  const issues = [];
  if (record.kind !== 'gate-binding-set/v1' || record.authorityEffect !== 'none')
    issues.push('binding_identity');
  if (record.definitionSetRef !== gateSetRef) issues.push('binding_definition_set_ref');
  const stageIds = new Set((loop.workflow?.stages || []).map(stage => stage.id));
  const bindingIds = new Set();
  for (const binding of record.bindings || []) {
    if (bindingIds.has(binding.id)) issues.push(`duplicate_binding:${binding.id}`);
    bindingIds.add(binding.id);
    if (!definitionIds.has(binding.gateDefinitionId))
      issues.push(`unknown_definition:${binding.id}`);
    if (binding.fromStageId !== null && !stageIds.has(binding.fromStageId))
      issues.push(`unknown_from_stage:${binding.id}`);
    if (!stageIds.has(binding.toStageId)) issues.push(`unknown_to_stage:${binding.id}`);
    if (!Array.isArray(binding.invalidationTriggers) || !binding.invalidationTriggers.length)
      issues.push(`binding_invalidation:${binding.id}`);
  }
  if (
    new Set((record.bindings || []).map(item => item.gateDefinitionId)).size !== expectedIds.length
  )
    issues.push('loop_binding_definition_coverage');
  return issues;
}

function checkWorkflow(workflow, definitions) {
  const issues = [];
  const declared = new Map((workflow.gateDefinitions || []).map(item => [item.id, item]));
  for (const [id, item] of declared) {
    const resolved = definitions.get(id);
    if (!resolved) issues.push(`workflow_unknown_definition:${id}`);
    else if (item.definitionRef !== resolved.ref) issues.push(`workflow_definition_ref:${id}`);
  }
  const edgeIds = new Set((workflow.edges || []).map(item => item.id));
  const bindingIds = new Set();
  for (const binding of workflow.gateBindings || []) {
    if (bindingIds.has(binding.id)) issues.push(`workflow_duplicate_binding:${binding.id}`);
    bindingIds.add(binding.id);
    if (!declared.has(binding.gateDefinitionId))
      issues.push(`workflow_undeclared_definition:${binding.id}`);
    if (!edgeIds.has(binding.edgeId)) issues.push(`workflow_unknown_edge:${binding.id}`);
  }
  for (const edge of workflow.edges || [])
    for (const ref of edge.gateBindingRefs || [])
      if (!bindingIds.has(ref)) issues.push(`workflow_missing_binding:${ref}`);
  return issues;
}

function checkRepository() {
  const setResult = checkGateSet(readJson(gateSetRef));
  const definitionIds = new Set(setResult.definitions.keys());
  const loopBindings = readJson(bindingRef);
  const loop = YAML.parse(fs.readFileSync(path.join(root, loopBindings.loopRef), 'utf8'));
  const workflow = readJson(workflowRef);
  const issues = [
    ...setResult.issues,
    ...checkLoopBindings(loopBindings, loop, definitionIds),
    ...checkWorkflow(workflow, setResult.definitions),
  ];
  return {
    ok: issues.length === 0,
    issues: [...new Set(issues)].sort(),
    definitions: definitionIds.size,
    loopBindings: loopBindings.bindings?.length || 0,
  };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else
    console.log(
      `Gate unit check passed (${result.definitions} definitions, ${result.loopBindings} Loop bindings)`,
    );
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = {
  checkGateDefinition,
  checkGateSet,
  checkLoopBindings,
  checkRepository,
  checkWorkflow,
};

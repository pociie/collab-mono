#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkRegistries, registries } = require('./check_workflow_pattern_registries.cjs');

function clone() {
  return structuredClone(registries());
}
function ids(records) {
  return checkRegistries(records).map(item => item.id);
}

test('registries validate the six-kernel contract', () => assert.deepEqual(checkRegistries(), []));
test('provider identity cannot become a pattern', () => {
  const value = clone();
  value.kernels.kernels[0].kernelId = 'orca_worker';
  assert.ok(ids(value).includes('provider_as_pattern'));
});
test('unknown adapter parents fail closed', () => {
  const value = clone();
  value.delivery.adapters.at(-1).parentAdapterId = 'delivery.missing';
  assert.ok(ids(value).includes('unknown_adapter_parent'));
});
test('delivery parent cycles fail closed', () => {
  const value = clone();
  value.delivery.adapters[3].parentAdapterId = 'delivery.context.moderated_debate.v1';
  assert.ok(ids(value).includes('adapter_cycle'));
});
test('delivery kernel mismatch fails closed', () => {
  const value = clone();
  value.delivery.adapters.at(-1).kernelId = 'pipeline';
  assert.ok(ids(value).includes('adapter_kernel_mismatch'));
});
test('delivery children cannot weaken a restricted parent surface', () => {
  const value = clone();
  const parent = value.delivery.adapters.at(-1);
  value.delivery.adapters.push({
    ...structuredClone(parent),
    adapterId: 'delivery.context.moderated_debate_child.v1',
    parentAdapterId: parent.adapterId,
    executionSurfaceCategory: 'any',
  });
  assert.ok(ids(value).includes('adapter_surface_weakening'));
});
test('strategy invariant weakening fails closed', () => {
  const value = clone();
  value.strategies.strategies[0].preservesInvariants.pop();
  assert.ok(ids(value).includes('strategy_invariant_weakening'));
});
test('strategy fallback routes are kernel-compatible and acyclic', () => {
  const incompatible = clone();
  incompatible.strategies.strategies[1].fallback.routes[0].kernelIds.push('supervisor');
  assert.ok(ids(incompatible).includes('strategy_fallback_kernel_mismatch'));

  const selfCycle = clone();
  selfCycle.strategies.strategies[0].fallback = {
    routes: [
      {
        strategyId: selfCycle.strategies.strategies[0].strategyId,
        kernelIds: ['pipeline'],
      },
    ],
    when: 'before_activation_only',
  };
  assert.ok(ids(selfCycle).includes('strategy_fallback_cycle'));

  const pairCycle = clone();
  pairCycle.strategies.strategies[0].fallback = {
    routes: [
      {
        strategyId: pairCycle.strategies.strategies[1].strategyId,
        kernelIds: ['pipeline'],
      },
    ],
    when: 'before_activation_only',
  };
  assert.ok(ids(pairCycle).includes('strategy_fallback_cycle'));
});
test('strategy fallback when and route presence agree', () => {
  const value = clone();
  value.strategies.strategies[0].fallback.when = 'before_activation_only';
  assert.ok(ids(value).includes('strategy_fallback_when_mismatch'));
});
test('runtime transition stays distinct from pre-activation fallback', () => {
  const unsupported = clone();
  unsupported.strategies.strategies[0].runtimeTransition.candidateKernelTransitions.push({
    sourceKernelId: 'pipeline',
    targetKernelId: 'pipeline',
  });
  assert.ok(ids(unsupported).includes('unsupported_runtime_transition_has_capability'));

  const reportOnly = clone();
  reportOnly.strategies.strategies[1].runtimeTransition.qualificationEvidenceRef =
    'qualification:unaccepted';
  assert.ok(ids(reportOnly).includes('report_only_runtime_transition_mismatch'));
});
test('runtime transition targets must be known and supported by the target strategy', () => {
  const value = clone();
  value.strategies.strategies[1].runtimeTransition.candidateKernelTransitions.push({
    sourceKernelId: 'pipeline',
    targetKernelId: 'missing_kernel',
  });
  const findingIds = ids(value);
  assert.ok(findingIds.includes('runtime_transition_unknown_kernel'));
  assert.ok(findingIds.includes('runtime_transition_target_unsupported'));
});
test('adapter invariant weakening fails closed', () => {
  const value = clone();
  value.delivery.adapters.at(-1).preservesInvariants.pop();
  assert.ok(ids(value).includes('adapter_invariant_weakening'));
});
test('collaboration adapters require resolvable and matching protocol bindings', () => {
  const incomplete = clone();
  const adapter = incomplete.delivery.adapters.find(
    item => item.adapterId === 'delivery.context.moderated_debate.v1',
  );
  delete adapter.canonicalProtocolExampleRef;
  assert.ok(ids(incomplete).includes('adapter_protocol_binding_incomplete'));

  const mismatch = clone();
  const mismatchedAdapter = mismatch.delivery.adapters.find(
    item => item.adapterId === 'delivery.context.moderated_debate.v1',
  );
  mismatchedAdapter.canonicalProtocolExampleRef =
    'artifacts/loop-architecture/package/distributed-collaboration-contract/examples/iterative-group-consultation.example.json';
  assert.ok(ids(mismatch).includes('adapter_protocol_binding_mismatch'));
});
test('registry profiles forbid late-bound dynamic source kinds', () => {
  const value = clone();
  value.responsibilities.profiles[0].sourceKind = 'dynamic';
  assert.ok(ids(value).includes('registry_profile_source_kind_invalid'));
});
test('duplicate responsibility profile slot bindings fail closed', () => {
  const exact = clone();
  exact.responsibilities.profiles[0].bindings.push(
    structuredClone(exact.responsibilities.profiles[0].bindings[0]),
  );
  const exactFindingIds = ids(exact);
  assert.ok(exactFindingIds.includes('schema'));
  assert.ok(exactFindingIds.includes('duplicate_profile_slot_binding'));

  const semantic = clone();
  semantic.responsibilities.profiles[0].bindings.push({
    slotId: semantic.responsibilities.profiles[0].bindings[0].slotId,
    assigneeRefs: ['responsibility:different-assignee'],
  });
  assert.ok(ids(semantic).includes('duplicate_profile_slot_binding'));
});
test('responsibility separation is checked', () => {
  const value = clone();
  value.responsibilities.profiles[0].bindings[1].assigneeRefs =
    value.responsibilities.profiles[0].bindings[0].assigneeRefs;
  assert.ok(ids(value).includes('profile_separation_violation'));
});
test('strategy, profile, and adapter IDs are unique registry identities', () => {
  const value = clone();
  value.strategies.strategies.push(structuredClone(value.strategies.strategies[0]));
  value.responsibilities.profiles.push(structuredClone(value.responsibilities.profiles[0]));
  value.delivery.adapters.push(structuredClone(value.delivery.adapters[0]));
  const findingIds = ids(value);
  assert.ok(findingIds.includes('duplicate_strategy'));
  assert.ok(findingIds.includes('duplicate_profile'));
  assert.ok(findingIds.includes('duplicate_adapter'));
});
test('absolute and path-traversing schema refs fail repository containment', () => {
  const absolute = clone();
  absolute.strategies.strategies[0].capabilitySchemaRef =
    '/Users/judangs/orca/workspaces/collab-mono/workflow-pattern-extensibility/artifacts/loop-architecture/package/workflow-pattern-registry-contract/schemas/strategy-capabilities.schema.json#/$defs/local_coordinator';
  assert.ok(ids(absolute).includes('unresolved_strategy_schema'));

  const traversal = clone();
  traversal.strategies.strategies[0].evidenceSchemaRef =
    '../workflow-pattern-registry-contract/schemas/execution-strategy-evidence.schema.json#/$defs/local_coordinator';
  assert.ok(ids(traversal).includes('unresolved_strategy_schema'));
});

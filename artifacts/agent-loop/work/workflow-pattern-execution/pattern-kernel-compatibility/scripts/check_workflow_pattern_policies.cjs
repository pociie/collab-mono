#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../../..');
const REAL_ROOT = fs.realpathSync(ROOT);
const REFS = Object.freeze({
  kernels:
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/workflow-pattern-kernels.json',
  strategies:
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/execution-strategies.json',
  responsibilities:
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/responsibility-profiles.json',
  delivery:
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/delivery-adapters.json',
});
const SCHEMAS = Object.freeze({
  kernels: 'schemas/workflow-pattern-kernel-policy.schema.json',
  strategies: 'schemas/execution-strategy-policy.schema.json',
  responsibilities: 'schemas/responsibility-profile-policy.schema.json',
  delivery: 'schemas/delivery-adapter-policy.schema.json',
});
const EXPECTED_KERNELS = Object.freeze([
  'pipeline',
  'fan_out_fan_in',
  'expert_pool',
  'generator_validator',
  'supervisor',
  'hierarchical_delegation',
]);

function repositoryPath(ref) {
  if (
    typeof ref !== 'string' ||
    !ref ||
    path.posix.isAbsolute(ref) ||
    path.win32.isAbsolute(ref) ||
    ref.includes('\\')
  )
    throw new Error(`repository ref must be relative: ${String(ref)}`);
  if (ref.split('/').includes('..')) throw new Error(`repository ref contains traversal: ${ref}`);
  const normalized = path.normalize(ref);
  if (normalized === '..' || normalized.startsWith(`..${path.sep}`))
    throw new Error(`repository ref escapes root: ${ref}`);
  const resolved = path.resolve(ROOT, normalized);
  if (resolved !== ROOT && !resolved.startsWith(`${ROOT}${path.sep}`))
    throw new Error(`repository ref escapes root: ${ref}`);
  if (fs.existsSync(resolved)) {
    const real = fs.realpathSync(resolved);
    if (real !== REAL_ROOT && !real.startsWith(`${REAL_ROOT}${path.sep}`))
      throw new Error(`repository ref resolves outside root: ${ref}`);
  }
  return resolved;
}
function load(ref) {
  return JSON.parse(fs.readFileSync(repositoryPath(ref), 'utf8'));
}
function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}
function duplicates(values) {
  const seen = new Set();
  return [
    ...new Set(
      values.filter(value => {
        if (seen.has(value)) return true;
        seen.add(value);
        return false;
      }),
    ),
  ];
}
function sortedEqual(left, right) {
  return JSON.stringify([...(left || [])].sort()) === JSON.stringify([...(right || [])].sort());
}
function schemaFindings(name, record) {
  const schema = JSON.parse(fs.readFileSync(path.join(PACKAGE, SCHEMAS[name]), 'utf8'));
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue('schema', `${name}: ${error.message}`, `$${error.instancePath.replaceAll('/', '.')}`),
  );
}
function splitRef(ref) {
  const [file, fragment = ''] = ref.split('#');
  return { file, fragment };
}
function resolveSchemaRef(ref) {
  const { file, fragment } = splitRef(ref);
  const record = load(file);
  if (!fragment) return record;
  if (!fragment.startsWith('/')) throw new Error(`unsupported JSON pointer: ${ref}`);
  return fragment
    .slice(1)
    .split('/')
    .reduce((value, token) => value?.[token.replaceAll('~1', '/').replaceAll('~0', '~')], record);
}
function repositoryRefExists(ref) {
  try {
    return fs.existsSync(repositoryPath(splitRef(ref).file));
  } catch {
    return false;
  }
}
function registries() {
  return Object.fromEntries(Object.entries(REFS).map(([name, ref]) => [name, load(ref)]));
}

function semanticFindings(records) {
  const findings = [];
  const kernels = records.kernels.kernels || [];
  const kernelIds = kernels.map(item => item.kernelId);
  if (JSON.stringify([...kernelIds].sort()) !== JSON.stringify([...EXPECTED_KERNELS].sort()))
    findings.push(
      issue(
        'closed_kernel_set_mismatch',
        'registry must contain exactly the six canonical kernels',
        '$.kernels',
      ),
    );
  for (const duplicate of duplicates(kernelIds))
    findings.push(issue('duplicate_kernel', duplicate, '$.kernels'));
  for (const [index, kernel] of kernels.entries()) {
    if (/(codex|orca|openai|claude|provider)/i.test(kernel.kernelId))
      findings.push(issue('provider_as_pattern', kernel.kernelId, `$.kernels.${index}.kernelId`));
    let resolved;
    try {
      resolved = resolveSchemaRef(kernel.configSchemaRef);
    } catch (error) {
      findings.push(
        issue('unresolved_config_schema', error.message, `$.kernels.${index}.configSchemaRef`),
      );
    }
    if (!resolved || typeof resolved !== 'object')
      findings.push(
        issue(
          'unresolved_config_schema',
          kernel.configSchemaRef,
          `$.kernels.${index}.configSchemaRef`,
        ),
      );
    if (!repositoryRefExists(kernel.canonicalV2ExampleRef))
      findings.push(
        issue(
          'missing_canonical_v2_example',
          kernel.canonicalV2ExampleRef,
          `$.kernels.${index}.canonicalV2ExampleRef`,
        ),
      );
    const slots = kernel.responsibilitySlots || [];
    const slotIds = slots.map(slot => slot.slotId);
    for (const slot of slots)
      for (const other of slot.separateFromSlotIds || [])
        if (!slotIds.includes(other))
          findings.push(
            issue(
              'unknown_separation_slot',
              `${slot.slotId}->${other}`,
              `$.kernels.${index}.responsibilitySlots`,
            ),
          );
  }
  const protectedInvariants = records.kernels.protectedInvariants || [];
  const strategies = records.strategies.strategies || [];
  for (const duplicate of duplicates(strategies.map(item => item.strategyId)))
    findings.push(issue('duplicate_strategy', duplicate, '$.strategies'));
  const strategyIds = new Set(strategies.map(item => item.strategyId));
  const strategyById = new Map(strategies.map(item => [item.strategyId, item]));
  for (const [index, strategy] of strategies.entries()) {
    if (!strategy.strategyId.startsWith(`strategy.${strategy.namespace}.`))
      findings.push(
        issue('strategy_namespace_mismatch', strategy.strategyId, `$.strategies.${index}`),
      );
    const unknown = (strategy.supportedKernelIds || []).filter(id => !kernelIds.includes(id));
    if (unknown.length)
      findings.push(
        issue(
          'strategy_unknown_kernel',
          unknown.join(', '),
          `$.strategies.${index}.supportedKernelIds`,
        ),
      );
    const weakened = protectedInvariants.filter(
      id => !(strategy.preservesInvariants || []).includes(id),
    );
    if (weakened.length)
      findings.push(
        issue(
          'strategy_invariant_weakening',
          weakened.join(', '),
          `$.strategies.${index}.preservesInvariants`,
        ),
      );
    const fallbackRoutes = strategy.fallback?.routes || [];
    if (
      (strategy.fallback?.when === 'never' && fallbackRoutes.length) ||
      (strategy.fallback?.when === 'before_activation_only' && !fallbackRoutes.length)
    )
      findings.push(
        issue(
          'strategy_fallback_when_mismatch',
          `${strategy.strategyId}:${strategy.fallback?.when}`,
          `$.strategies.${index}.fallback`,
        ),
      );
    for (const [routeIndex, fallback] of fallbackRoutes.entries()) {
      const target = strategyById.get(fallback.strategyId);
      if (!strategyIds.has(fallback.strategyId))
        findings.push(
          issue(
            'unknown_strategy_fallback',
            fallback.strategyId,
            `$.strategies.${index}.fallback.routes.${routeIndex}`,
          ),
        );
      const incompatibleKernelIds = (fallback.kernelIds || []).filter(
        kernelId =>
          !strategy.supportedKernelIds.includes(kernelId) ||
          !target?.supportedKernelIds.includes(kernelId),
      );
      if (incompatibleKernelIds.length)
        findings.push(
          issue(
            'strategy_fallback_kernel_mismatch',
            `${fallback.strategyId}:${incompatibleKernelIds.join(', ')}`,
            `$.strategies.${index}.fallback.routes.${routeIndex}.kernelIds`,
          ),
        );
    }
    for (const field of ['capabilitySchemaRef', 'evidenceSchemaRef']) {
      try {
        if (!resolveSchemaRef(strategy[field])) throw new Error(strategy[field]);
      } catch (error) {
        findings.push(
          issue('unresolved_strategy_schema', error.message, `$.strategies.${index}.${field}`),
        );
      }
    }
    if (!repositoryRefExists(strategy.canonicalExampleRef))
      findings.push(
        issue(
          'missing_strategy_example',
          strategy.canonicalExampleRef,
          `$.strategies.${index}.canonicalExampleRef`,
        ),
      );
    const runtimeTransition = strategy.runtimeTransition;
    if (!repositoryRefExists(runtimeTransition?.contractRef))
      findings.push(
        issue(
          'missing_runtime_transition_contract',
          String(runtimeTransition?.contractRef),
          `$.strategies.${index}.runtimeTransition.contractRef`,
        ),
      );
    const transitionPairs = runtimeTransition?.candidateKernelTransitions || [];
    for (const duplicate of duplicates(
      transitionPairs.map(row => `${row.sourceKernelId}->${row.targetKernelId}`),
    ))
      findings.push(
        issue(
          'duplicate_runtime_kernel_transition',
          duplicate,
          `$.strategies.${index}.runtimeTransition.candidateKernelTransitions`,
        ),
      );
    for (const [transitionIndex, transition] of transitionPairs.entries()) {
      const unknownTransitionKernel = [transition.sourceKernelId, transition.targetKernelId].filter(
        kernelId => !kernelIds.includes(kernelId),
      );
      if (unknownTransitionKernel.length)
        findings.push(
          issue(
            'runtime_transition_unknown_kernel',
            unknownTransitionKernel.join(', '),
            `$.strategies.${index}.runtimeTransition.candidateKernelTransitions.${transitionIndex}`,
          ),
        );
      if (!strategy.supportedKernelIds.includes(transition.targetKernelId))
        findings.push(
          issue(
            'runtime_transition_target_unsupported',
            transition.targetKernelId,
            `$.strategies.${index}.runtimeTransition.candidateKernelTransitions.${transitionIndex}`,
          ),
        );
    }
    if (
      runtimeTransition?.status === 'unsupported' &&
      (transitionPairs.length ||
        runtimeTransition.qualificationEvidenceRef ||
        !sortedEqual(runtimeTransition.safePointPolicies || [], ['before_activation_only']))
    )
      findings.push(
        issue(
          'unsupported_runtime_transition_has_capability',
          strategy.strategyId,
          `$.strategies.${index}.runtimeTransition`,
        ),
      );
    if (
      runtimeTransition?.status === 'report_only_candidate' &&
      (runtimeTransition.qualificationEvidenceRef || !transitionPairs.length)
    )
      findings.push(
        issue(
          'report_only_runtime_transition_mismatch',
          strategy.strategyId,
          `$.strategies.${index}.runtimeTransition`,
        ),
      );
    if (
      runtimeTransition?.status === 'qualified' &&
      (!runtimeTransition.qualificationEvidenceRef || !transitionPairs.length)
    )
      findings.push(
        issue(
          'qualified_runtime_transition_missing_evidence',
          strategy.strategyId,
          `$.strategies.${index}.runtimeTransition`,
        ),
      );
  }
  for (const kernelId of kernelIds) {
    const visiting = new Set();
    const visited = new Set();
    const visit = strategyId => {
      if (visiting.has(strategyId)) return true;
      if (visited.has(strategyId)) return false;
      visiting.add(strategyId);
      const strategy = strategyById.get(strategyId);
      const cyclic = (strategy?.fallback?.routes || [])
        .filter(route => route.kernelIds.includes(kernelId) && strategyById.has(route.strategyId))
        .some(route => visit(route.strategyId));
      visiting.delete(strategyId);
      visited.add(strategyId);
      return cyclic;
    };
    for (const strategyId of strategyIds)
      if (visit(strategyId)) {
        findings.push(issue('strategy_fallback_cycle', kernelId, '$.strategies'));
        break;
      }
  }
  const profiles = records.responsibilities.profiles || [];
  for (const duplicate of duplicates(profiles.map(item => item.profileId)))
    findings.push(issue('duplicate_profile', duplicate, '$.profiles'));
  for (const [index, profile] of profiles.entries()) {
    if (!['registered', 'third_party'].includes(profile.sourceKind))
      findings.push(
        issue(
          'registry_profile_source_kind_invalid',
          `${profile.profileId}:${profile.sourceKind}`,
          `$.profiles.${index}.sourceKind`,
        ),
      );
    const kernel = kernels.find(item => item.kernelId === profile.kernelId);
    if (!kernel) {
      findings.push(
        issue('profile_unknown_kernel', profile.kernelId, `$.profiles.${index}.kernelId`),
      );
      continue;
    }
    const slots = new Map(kernel.responsibilitySlots.map(slot => [slot.slotId, slot]));
    const bindings = new Map(
      (profile.bindings || []).map(binding => [binding.slotId, binding.assigneeRefs || []]),
    );
    for (const duplicate of duplicates((profile.bindings || []).map(binding => binding.slotId)))
      findings.push(
        issue(
          'duplicate_profile_slot_binding',
          `${profile.profileId}:${duplicate}`,
          `$.profiles.${index}.bindings`,
        ),
      );
    for (const [slotId, slot] of slots) {
      const assignees = bindings.get(slotId) || [];
      const validCount =
        slot.cardinality === 'exactly_one'
          ? assignees.length === 1
          : slot.cardinality === 'two_or_more'
            ? assignees.length >= 2
            : assignees.length >= 1;
      if (!validCount)
        findings.push(
          issue(
            'profile_cardinality_mismatch',
            `${profile.profileId}:${slotId}`,
            `$.profiles.${index}.bindings`,
          ),
        );
      for (const separated of slot.separateFromSlotIds) {
        const overlap = assignees.filter(ref => (bindings.get(separated) || []).includes(ref));
        if (overlap.length)
          findings.push(
            issue(
              'profile_separation_violation',
              `${slotId}/${separated}: ${overlap.join(', ')}`,
              `$.profiles.${index}.bindings`,
            ),
          );
      }
    }
    for (const slotId of bindings.keys())
      if (!slots.has(slotId))
        findings.push(issue('profile_unknown_slot', slotId, `$.profiles.${index}.bindings`));
  }
  const deliveryProtected = records.delivery.protectedInvariants || [];
  const adapters = records.delivery.adapters || [];
  for (const duplicate of duplicates(adapters.map(item => item.adapterId)))
    findings.push(issue('duplicate_adapter', duplicate, '$.adapters'));
  const adapterById = new Map(adapters.map(adapter => [adapter.adapterId, adapter]));
  for (const [index, adapter] of adapters.entries()) {
    if (!kernelIds.includes(adapter.kernelId))
      findings.push(
        issue('adapter_unknown_kernel', adapter.kernelId, `$.adapters.${index}.kernelId`),
      );
    const weakened = deliveryProtected.filter(
      id => !(adapter.preservesInvariants || []).includes(id),
    );
    if (weakened.length)
      findings.push(
        issue(
          'adapter_invariant_weakening',
          weakened.join(', '),
          `$.adapters.${index}.preservesInvariants`,
        ),
      );
    const protocolSchemaRef = adapter.collaborationProtocolSchemaRef;
    const protocolExampleRef = adapter.canonicalProtocolExampleRef;
    if (Boolean(protocolSchemaRef) !== Boolean(protocolExampleRef))
      findings.push(
        issue('adapter_protocol_binding_incomplete', adapter.adapterId, `$.adapters.${index}`),
      );
    if (protocolSchemaRef && protocolExampleRef) {
      try {
        const protocolSchema = resolveSchemaRef(protocolSchemaRef);
        const protocolExample = load(protocolExampleRef);
        const validate = new Ajv2020({
          allErrors: true,
          strict: false,
          validateFormats: false,
        }).compile(protocolSchema);
        if (!validate(protocolExample))
          findings.push(
            issue(
              'adapter_protocol_example_invalid',
              (validate.errors || []).map(error => error.message).join(', '),
              `$.adapters.${index}.canonicalProtocolExampleRef`,
            ),
          );
        if (
          protocolExample?.kernelBinding?.kernelId !== adapter.kernelId ||
          protocolExample?.kernelBinding?.deliveryAdapterId !== adapter.adapterId
        )
          findings.push(
            issue('adapter_protocol_binding_mismatch', adapter.adapterId, `$.adapters.${index}`),
          );
      } catch (error) {
        findings.push(issue('unresolved_adapter_protocol', error.message, `$.adapters.${index}`));
      }
    }
    if (adapter.parentAdapterId) {
      const parent = adapterById.get(adapter.parentAdapterId);
      if (!parent)
        findings.push(
          issue(
            'unknown_adapter_parent',
            adapter.parentAdapterId,
            `$.adapters.${index}.parentAdapterId`,
          ),
        );
      else if (parent.kernelId !== adapter.kernelId)
        findings.push(
          issue(
            'adapter_kernel_mismatch',
            `${adapter.kernelId} != ${parent.kernelId}`,
            `$.adapters.${index}`,
          ),
        );
      else if (
        parent.executionSurfaceCategory !== 'any' &&
        adapter.executionSurfaceCategory !== parent.executionSurfaceCategory
      )
        findings.push(
          issue(
            'adapter_surface_weakening',
            `${adapter.executionSurfaceCategory} does not preserve ${parent.executionSurfaceCategory}`,
            `$.adapters.${index}.executionSurfaceCategory`,
          ),
        );
    }
    const visited = new Set([adapter.adapterId]);
    let cursor = adapter;
    while (cursor?.parentAdapterId) {
      if (visited.has(cursor.parentAdapterId)) {
        findings.push(issue('adapter_cycle', adapter.adapterId, `$.adapters.${index}`));
        break;
      }
      visited.add(cursor.parentAdapterId);
      cursor = adapterById.get(cursor.parentAdapterId);
    }
  }
  for (const kernel of kernels) {
    const adapter = adapterById.get(kernel.baselineDeliveryAdapterId);
    if (!adapter || adapter.parentAdapterId !== null || adapter.kernelId !== kernel.kernelId)
      findings.push(issue('invalid_baseline_delivery_adapter', kernel.kernelId, '$.kernels'));
  }
  return findings;
}

function checkRegistries(records = registries()) {
  return [
    ...Object.entries(records).flatMap(([name, record]) => schemaFindings(name, record)),
    ...semanticFindings(records),
  ].sort((a, b) =>
    `${a.pointer}:${a.id}:${a.reason}`.localeCompare(`${b.pointer}:${b.id}:${b.reason}`),
  );
}
function reportFor(records = registries()) {
  const findings = checkRegistries(records);
  return {
    kind: 'workflow-pattern-registry-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
}
function main(argv) {
  const report = reportFor();
  process.stdout.write(`${JSON.stringify(report, null, argv.includes('--pretty') ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = {
  EXPECTED_KERNELS,
  REFS,
  checkRegistries,
  registries,
  reportFor,
  repositoryPath,
  resolveSchemaRef,
};

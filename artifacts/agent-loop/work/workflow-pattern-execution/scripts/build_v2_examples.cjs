#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '../../../../..');
const KERNEL_REGISTRY_REF =
  'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/workflow-pattern-kernels.json';
const STRATEGY_REGISTRY_REF =
  'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/execution-strategies.json';
const DELIVERY_REGISTRY_REF =
  'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/delivery-adapters.json';
function registries() {
  const base =
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy';
  return {
    kernels: JSON.parse(
      fs.readFileSync(path.resolve(ROOT, base, 'workflow-pattern-kernels.json'), 'utf8'),
    ),
    strategies: JSON.parse(
      fs.readFileSync(path.resolve(ROOT, base, 'execution-strategies.json'), 'utf8'),
    ),
    delivery: JSON.parse(
      fs.readFileSync(path.resolve(ROOT, base, 'delivery-adapters.json'), 'utf8'),
    ),
    responsibilities: JSON.parse(
      fs.readFileSync(path.resolve(ROOT, base, 'responsibility-profiles.json'), 'utf8'),
    ),
  };
}
const CONFIGS = Object.freeze({
  pipeline: {
    stages: ['stage:collect', 'stage:transform', 'stage:publish'],
    terminalOutputRef: 'output:stage:publish',
    stopPolicy: 'stop_at_first_invalid_stage',
  },
  fan_out_fan_in: {
    lanes: ['lane:correctness', 'lane:compatibility'],
    aggregationRule: 'all_required',
    concurrencyCap: 2,
  },
  expert_pool: {
    candidateCapabilities: ['capability:schema', 'capability:migration'],
    selectedCapability: 'capability:schema',
    selectedRouteReasonRef: 'route-reason:schema-selected',
    rejectedCandidateReasons: [
      {
        capabilityRef: 'capability:migration',
        reasonRef: 'route-reason:migration-not-selected',
      },
    ],
    fallbackPolicy: 'require_context',
  },
  generator_validator: {
    criteriaRef: 'criteria:generator-validator:v2',
    maxRevisions: 2,
    unchangedFingerprintPolicy: 'replan',
  },
  supervisor: {
    assignmentRuleRef: 'rule:runtime-gap-discovery',
    workerCap: 2,
    taskCap: 3,
    interruptionPolicy: 'freeze_dynamic_task_set',
    frozenTaskSetRef: 'task-set:supervisor:frozen:r1',
    discoveredTaskRefs: ['task:discovered-1', 'task:discovered-2'],
    aggregationOwnerRef: 'responsibility:supervisor',
  },
  hierarchical_delegation: {
    maxDepth: 2,
    maxChildren: 2,
    localSynthesisRequired: true,
    escalationPolicyRef: 'policy:subtree-escalation',
  },
});
const UNIT_SHAPES = Object.freeze({
  pipeline: [
    ['stage:collect', 'stage_owner'],
    ['stage:transform', 'stage_owner'],
    ['stage:publish', 'stage_owner'],
  ],
  fan_out_fan_in: [
    ['lane:correctness', 'lane_owner'],
    ['lane:compatibility', 'lane_owner'],
    ['synthesis:fan-in', 'fan_in_owner'],
  ],
  expert_pool: [['route:selected-specialist', 'specialist']],
  generator_validator: [['attempt:1', 'generator']],
  supervisor: [
    ['task:discovered-1', 'worker'],
    ['task:discovered-2', 'worker'],
    ['synthesis:supervisor', 'supervisor'],
  ],
  hierarchical_delegation: [
    ['subtree:child', 'child_lead'],
    ['subtree:root', 'parent_lead'],
  ],
});
const UNIT_KIND = Object.freeze({
  pipeline: 'stage',
  fan_out_fan_in: 'lane',
  expert_pool: 'route',
  generator_validator: 'attempt',
  supervisor: 'task',
  hierarchical_delegation: 'subtree',
});

function strategyFor(kernelId, records) {
  const strategyId = ['pipeline', 'expert_pool', 'generator_validator'].includes(kernelId)
    ? 'strategy.local.coordinator/v1'
    : 'strategy.orca.orchestration/v1';
  return records.strategies.strategies.find(item => item.strategyId === strategyId);
}
function evidenceFor(strategy, executionUnits) {
  if (strategy.executionSurfaceCategory === 'local_coordinator')
    return {
      commandReceiptRefs: ['receipt:local-command'],
      outputDigestRefs: ['digest:local-output'],
    };
  if (strategy.executionSurfaceCategory === 'delegated_subagent')
    return {
      delegationReceiptRefs: ['receipt:delegation'],
      resultReceiptRefs: ['receipt:subagent-result'],
      settlementReceiptRefs: ['receipt:subagent-settlement'],
    };
  return {
    unitReceipts: executionUnits.map(unit => ({
      unitRef: unit.unitRef,
      ownerRef: unit.assigneeRef,
      taskRef: `task:${unit.unitRef}`,
      dispatchRef: `dispatch:${unit.unitRef}`,
      workerRef: `worker:${unit.unitRef}`,
      terminalRef: `terminal:${unit.unitRef}`,
      claimRefs: [`claim:${unit.unitRef}`],
      taskAcknowledgementRef: `receipt:${unit.unitRef}:task-acknowledged`,
      outputDeliveryRef: `receipt:${unit.unitRef}:output-delivered`,
      workerDoneAcceptanceRef: `receipt:${unit.unitRef}:worker-done-accepted`,
      dispatchClosureRef: `receipt:${unit.unitRef}:dispatch-closed`,
      terminalDispositionRef: `receipt:${unit.unitRef}:terminal-disposed`,
      claimDispositionRefs: [`receipt:${unit.unitRef}:claim-disposed`],
    })),
  };
}
function capabilityFor(strategy) {
  if (strategy.executionSurfaceCategory === 'local_coordinator')
    return { workspaceRead: true, artifactWrite: true, commandExecute: true };
  if (strategy.executionSurfaceCategory === 'delegated_subagent')
    return { delegate: true, resultDelivery: true, settlement: true };
  return {
    taskDispatch: true,
    workerAcknowledgement: true,
    completionDelivery: true,
    resourceSettlement: true,
  };
}
function digestRefs(refs) {
  return `sha256:${crypto.createHash('sha256').update(JSON.stringify(refs)).digest('hex')}`;
}
function assignUnitOwners(executionUnits, assignments) {
  const offsets = new Map();
  for (const unit of executionUnits) {
    const assignees = assignments.find(item => item.slotId === unit.slotId)?.assigneeRefs || [];
    const offset = offsets.get(unit.slotId) || 0;
    unit.assigneeRef = assignees[offset % assignees.length];
    offsets.set(unit.slotId, offset + 1);
  }
}
function handoffsFor(kernelId, executionUnits) {
  if (kernelId === 'fan_out_fan_in') {
    const synthesis = executionUnits.find(unit => unit.unitKind === 'synthesis');
    return executionUnits
      .filter(unit => unit.unitKind === 'lane')
      .map((unit, index) => ({
        handoffRef: `handoff:lane:${index + 1}:to-synthesis`,
        fromUnitRef: unit.unitRef,
        toUnitRef: synthesis.unitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  }
  if (kernelId === 'supervisor') {
    const synthesis = executionUnits.find(unit => unit.unitKind === 'synthesis');
    return executionUnits
      .filter(unit => unit.unitKind === 'task')
      .map((unit, index) => ({
        handoffRef: `handoff:task:${index + 1}:to-synthesis`,
        fromUnitRef: unit.unitRef,
        toUnitRef: synthesis.unitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  }
  if (kernelId === 'hierarchical_delegation')
    return executionUnits
      .filter(unit => unit.parentUnitRef !== null)
      .map((unit, index) => ({
        handoffRef: `handoff:subtree:${index + 1}:to-parent`,
        fromUnitRef: unit.unitRef,
        toUnitRef: unit.parentUnitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  if (kernelId !== 'pipeline') return [];
  return executionUnits.slice(1).map((unit, index) => ({
    handoffRef: `handoff:${index + 1}`,
    fromUnitRef: executionUnits[index].unitRef,
    toUnitRef: unit.unitRef,
    payloadRefs: executionUnits[index].declaredOutputRefs,
    state: 'acknowledged',
  }));
}
function candidateRefsFor(kernelId, executionUnits) {
  if (kernelId === 'pipeline') return [CONFIGS.pipeline.terminalOutputRef];
  if (kernelId === 'fan_out_fan_in' || kernelId === 'supervisor')
    return executionUnits.find(unit => unit.unitKind === 'synthesis').declaredOutputRefs;
  if (kernelId === 'hierarchical_delegation')
    return executionUnits.find(unit => unit.parentUnitRef === null).declaredOutputRefs;
  return executionUnits.at(-1).declaredOutputRefs;
}
function declaredResourcesFor(strategy, executionUnits) {
  if (strategy.executionSurfaceCategory === 'orchestration_runtime')
    return executionUnits.flatMap(unit =>
      [
        ['task', `task:${unit.unitRef}`],
        ['dispatch', `dispatch:${unit.unitRef}`],
        ['worker', `worker:${unit.unitRef}`],
        ['terminal', `terminal:${unit.unitRef}`],
        ['claim', `claim:${unit.unitRef}`],
      ].map(([kind, resourceRef]) => ({
        resourceRef,
        kind,
        ownerRef: unit.assigneeRef,
        expectedDisposition: 'settled',
      })),
    );
  return executionUnits.flatMap(unit => [
    {
      resourceRef: `process:${unit.unitRef}`,
      kind: 'process',
      ownerRef: unit.assigneeRef,
      expectedDisposition: 'settled',
    },
    {
      resourceRef: `claim:${unit.unitRef}`,
      kind: 'claim',
      ownerRef: unit.assigneeRef,
      expectedDisposition: 'settled',
    },
  ]);
}
function assignmentsFor(kernel, profile) {
  const profileBindings = new Map((profile?.bindings || []).map(item => [item.slotId, item]));
  return kernel.responsibilitySlots.map(slot => ({
    slotId: slot.slotId,
    responsibilityClass: slot.responsibilityClass,
    assigneeRefs:
      profileBindings.get(slot.slotId)?.assigneeRefs ||
      (slot.cardinality === 'two_or_more' ||
      (kernel.kernelId === 'supervisor' && slot.slotId === 'worker')
        ? [`responsibility:${slot.slotId}:1`, `responsibility:${slot.slotId}:2`]
        : [`responsibility:${slot.slotId}`]),
  }));
}
function unitKind(kernelId, unitRef) {
  return unitRef.startsWith('synthesis:') ? 'synthesis' : UNIT_KIND[kernelId];
}
function buildExample(kernel, records, options = {}) {
  const strategy = options.strategy || strategyFor(kernel.kernelId, records);
  const shapes = UNIT_SHAPES[kernel.kernelId];
  const profile = records.responsibilities.profiles.find(
    item => item.profileId === options.profileRef,
  );
  const assignments = assignmentsFor(kernel, profile);
  const executionUnits = shapes.map(([unitRef, slotId], index) => ({
    unitRef,
    unitKind: unitKind(kernel.kernelId, unitRef),
    slotId,
    inputRefs: index === 0 ? ['input:canonical-v2'] : [`output:${shapes[index - 1][0]}`],
    declaredOutputRefs: [`output:${unitRef}`],
    state: 'completed',
    strategyEvidenceRefs: ['evidence:strategy'],
  }));
  if (kernel.kernelId === 'fan_out_fan_in') {
    const lanes = executionUnits.filter(unit => unit.unitKind === 'lane');
    const synthesis = executionUnits.find(unit => unit.unitKind === 'synthesis');
    for (const lane of lanes) lane.inputRefs = ['input:canonical-v2'];
    synthesis.inputRefs = lanes.flatMap(unit => unit.declaredOutputRefs);
  }
  if (kernel.kernelId === 'generator_validator') {
    const attempt = executionUnits[0];
    attempt.attemptRevision = 0;
    attempt.candidateDigest = digestRefs(attempt.declaredOutputRefs);
    attempt.fingerprintRef = 'fingerprint:attempt:1';
    attempt.criteriaRevision = `criteria-revision:${kernel.kernelId}:v1`;
    attempt.validatorDecision = 'pending';
    attempt.validatorEvidenceRefs = [];
  }
  if (kernel.kernelId === 'supervisor') {
    const tasks = executionUnits.filter(unit => unit.unitKind === 'task');
    const synthesis = executionUnits.find(unit => unit.unitKind === 'synthesis');
    for (const task of tasks) {
      task.inputRefs = ['input:canonical-v2'];
      task.assignmentEvidenceRef = `assignment-evidence:${task.unitRef}`;
      task.taskSetRef = CONFIGS.supervisor.frozenTaskSetRef;
    }
    synthesis.inputRefs = tasks.flatMap(unit => unit.declaredOutputRefs);
  }
  if (kernel.kernelId === 'hierarchical_delegation') {
    const [child, root] = executionUnits;
    child.inputRefs = ['input:canonical-v2'];
    child.parentUnitRef = root.unitRef;
    child.depth = 2;
    child.subareaRef = 'subarea:child';
    root.inputRefs = child.declaredOutputRefs;
    root.parentUnitRef = null;
    root.depth = 1;
    root.subareaRef = 'subarea:root';
  }
  assignUnitOwners(executionUnits, assignments);
  const outputRefs = executionUnits.flatMap(unit => unit.declaredOutputRefs);
  const candidateRefs = candidateRefsFor(kernel.kernelId, executionUnits);
  const candidateDigest = digestRefs(candidateRefs);
  const declaredResources = declaredResourcesFor(strategy, executionUnits);
  const resourceUniverseRef = `resource-universe:${options.name || kernel.kernelId}:v1`;
  const resourceUniverseDigest = digestRefs(declaredResources);
  const adapterId = options.adapterId || kernel.baselineDeliveryAdapterId;
  const adapter = records.delivery.adapters.find(item => item.adapterId === adapterId);
  const resolvedParentChain = [adapter.adapterId];
  if (adapter.parentAdapterId) resolvedParentChain.push(adapter.parentAdapterId);
  return {
    kind: 'workflow-pattern-execution-record/v2',
    schemaVersion: 2,
    status: 'report_only',
    authorityEffect: 'none',
    recordRef: `pattern-execution:v2:${options.name || kernel.kernelId}`,
    objective: {
      objectiveRef: 'objective:canonical-v2-examples',
      objectiveRevision: 'revision:1',
      phaseRef: `phase:${kernel.kernelId}`,
      phaseRevision: 'revision:1',
    },
    pattern: {
      kernelId: kernel.kernelId,
      registryRef: KERNEL_REGISTRY_REF,
      configSchemaRef: kernel.configSchemaRef,
      semanticValidatorId: kernel.semanticValidatorId,
      config: CONFIGS[kernel.kernelId],
      compositionModifiers: options.modifiers || [],
    },
    executionStrategy: {
      resolution: 'selected',
      registryRef: STRATEGY_REGISTRY_REF,
      strategyId: strategy.strategyId,
      executionSurfaceCategory: strategy.executionSurfaceCategory,
      evidenceSchemaRef: strategy.evidenceSchemaRef,
      capabilityEvidenceRefs: ['capability:verified'],
      capabilityEvidence: capabilityFor(strategy),
      budget: {
        maxExecutionUnits: strategy.budgets.maxExecutionUnits,
        maxConcurrentUnits: strategy.budgets.maxConcurrentUnits,
        maxRetries: strategy.budgets.maxRetries,
      },
      evidence: evidenceFor(strategy, executionUnits),
    },
    responsibilityBindings: {
      profileRef: options.profileRef || `responsibility-profile:example:${kernel.kernelId}/v1`,
      sourceKind: options.sourceKind || 'dynamic',
      assignments,
    },
    executionUnits,
    handoffs: handoffsFor(kernel.kernelId, executionUnits),
    outputAccounting: {
      policyId: kernel.outputAccounting.policyId,
      entries: outputRefs.map(outputRef => ({
        outputRef,
        state: 'present',
        presentEvidenceRef: `evidence:${outputRef}`,
      })),
      complete: true,
    },
    lifecycle: {
      selected: { state: 'selected', evidenceRefs: ['evidence:selection'] },
      activated: { state: 'activated', evidenceRefs: ['evidence:activation'] },
      completed: { state: 'completed', evidenceRefs: ['evidence:completion'] },
      accepted: { state: 'not_reached', evidenceRefs: [] },
      converged: { state: 'not_reached', evidenceRefs: [] },
    },
    validation: {
      validatorRef:
        assignments.find(item => item.slotId === 'validator')?.assigneeRefs[0] ||
        'responsibility:validator',
      candidateRefs,
      candidateDigest,
      criteriaRef:
        kernel.kernelId === 'generator_validator'
          ? CONFIGS.generator_validator.criteriaRef
          : `criteria:${kernel.kernelId}`,
      criteriaRevision: `criteria-revision:${kernel.kernelId}:v1`,
      decision: 'pending',
      independentFromRefs: [
        ...new Set(
          assignments
            .filter(item => item.slotId !== 'validator')
            .flatMap(item => item.assigneeRefs),
        ),
      ],
      decisionEvidence: [],
    },
    deliveryResolution: {
      registryRef: DELIVERY_REGISTRY_REF,
      adapterId,
      resolvedParentChain,
      executionSurfaceCategory: strategy.executionSurfaceCategory,
      candidateRefs,
      candidateDigest,
      disposition: 'pending',
    },
    declaredResourceUniverse: {
      universeRef: resourceUniverseRef,
      bindingRef: `resource-inventory-binding:${options.name || kernel.kernelId}:v1`,
      universeDigest: resourceUniverseDigest,
      resources: declaredResources,
    },
    settlement: {
      resourceUniverseRef,
      resourceUniverseDigest,
      resources: declaredResources.map(resource => ({
        resourceRef: resource.resourceRef,
        kind: resource.kind,
        ownerRef: resource.ownerRef,
        disposition: resource.expectedDisposition,
        evidenceRef: `settlement:${resource.resourceRef}`,
      })),
      overall: 'settled',
    },
  };
}
function outputRefFor(kernelId) {
  const names = {
    fan_out_fan_in: 'fan-out-fan-in',
    expert_pool: 'expert-pool',
    generator_validator: 'generator-validator',
    hierarchical_delegation: 'hierarchical-delegation',
  };
  return `artifacts/agent-loop/work/workflow-pattern-execution/examples/v2/${names[kernelId] || kernelId}.example.json`;
}
function buildExamples(records = registries()) {
  const examples = Object.fromEntries(
    records.kernels.kernels.map(kernel => [
      outputRefFor(kernel.kernelId),
      buildExample(kernel, records),
    ]),
  );
  const kernel = records.kernels.kernels.find(item => item.kernelId === 'generator_validator');
  const strategy = records.strategies.strategies.find(
    item => item.strategyId === 'strategy.orca.orchestration/v1',
  );
  examples[
    'artifacts/agent-loop/work/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
  ] = buildExample(kernel, records, {
    name: 'moderated_debate',
    strategy,
    adapterId: 'delivery.context.moderated_debate.v1',
    modifiers: ['modifier:moderated_debate'],
    sourceKind: 'third_party',
    profileRef: 'responsibility-profile:moderated-debate/v1',
  });
  const pipeline = records.kernels.kernels.find(item => item.kernelId === 'pipeline');
  const codex = records.strategies.strategies.find(
    item => item.strategyId === 'strategy.openai.codex_subagent/v1',
  );
  examples[
    'artifacts/agent-loop/work/workflow-pattern-execution/examples/v2/strategy-codex-subagent.example.json'
  ] = buildExample(pipeline, records, {
    name: 'strategy-codex-subagent',
    strategy: codex,
  });
  return examples;
}
function writeExamples() {
  const examples = buildExamples();
  for (const [ref, value] of Object.entries(examples)) {
    const file = path.resolve(ROOT, ref);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
  }
  return examples;
}
function main(argv) {
  const examples = argv.includes('--write') ? writeExamples() : buildExamples();
  process.stdout.write(`${JSON.stringify(Object.keys(examples), null, 2)}\n`);
  return 0;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { buildExample, buildExamples, writeExamples };

#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  registries,
} = require('../../../../loop-architecture/package/workflow-pattern-registry-contract/scripts/check_workflow_pattern_registries.cjs');

const KERNEL_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/workflow-pattern-kernels.json';
const STRATEGY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/execution-strategies.json';
const DELIVERY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/delivery-adapters.json';
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  return value;
}
function sourceDigest(value) {
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(value)))
    .digest('hex')}`;
}
function ownersFor(record, slotId) {
  const pattern = record.pattern || {};
  const values =
    {
      stage_owner: (pattern.stages || []).map(item => item.ownerRef),
      lane_owner: (pattern.lanes || []).map(item => item.ownerRef),
      fan_in_owner: [pattern.aggregation?.synthesisOwnerRef],
      router: [pattern.routerOwnerRef || record.input?.assignmentSetRef],
      specialist: [pattern.selectedSpecialistRef],
      generator: [pattern.generatorRef],
      supervisor: [pattern.supervisorRef],
      worker: (pattern.tasks || []).map(item => item.ownerRef || item.workerRef),
      parent_lead: [pattern.rootOwnerRef],
      child_lead: (pattern.levels || [])
        .filter(item => item.ownerRef !== pattern.rootOwnerRef)
        .map(item => item.ownerRef),
      validator: [record.validation?.validatorOwnerRef || pattern.validatorRef],
      delivery_owner: [record.deliveryHandoff?.deliveryOwnerRef],
    }[slotId] || [];
  return [...new Set(values.filter(Boolean))];
}
function configFor(patternId, pattern) {
  if (patternId === 'pipeline')
    return {
      stages: pattern.stages.map(item => item.stageRef),
      stopPolicy: 'stop_at_first_invalid_stage',
    };
  if (patternId === 'fan_out_fan_in')
    return {
      lanes: pattern.lanes.map(item => item.laneRef),
      aggregationRule: pattern.aggregation?.rule || 'all_required',
      concurrencyCap: pattern.concurrencyCap,
    };
  if (patternId === 'expert_pool')
    return {
      candidateCapabilities: pattern.candidates.map(item => item.capabilityRef),
      selectedCapability:
        pattern.candidates.find(item => item.specialistRef === pattern.selectedSpecialistRef)
          ?.capabilityRef || pattern.candidates[0].capabilityRef,
      fallbackPolicy: 'require_context',
    };
  if (patternId === 'generator_validator')
    return {
      criteriaRef: pattern.criteriaRef,
      maxRevisions: pattern.maxRevisions,
      unchangedFingerprintPolicy: ['replan', 'hitl', 'stop'].includes(
        pattern.unchangedFingerprintAction,
      )
        ? pattern.unchangedFingerprintAction
        : 'stop',
    };
  if (patternId === 'supervisor')
    return {
      assignmentRuleRef: pattern.dynamicAssignmentRuleRef,
      workerCap: pattern.workerCap,
      taskCap: pattern.maxTasks,
      interruptionPolicy: 'freeze_dynamic_task_set',
    };
  return {
    maxDepth: pattern.maxDepth,
    maxChildren: pattern.maxChildrenPerParent,
    localSynthesisRequired: true,
    escalationPolicyRef: pattern.escalationPolicyRef,
  };
}
function unitsFor(record, patternId) {
  const outputs = [...record.input.exactOutputRefs];
  const pattern = record.pattern;
  let refs = [];
  let slots = [];
  let kinds = [];
  if (patternId === 'pipeline') {
    refs = pattern.stages.map(item => item.stageRef);
    slots = refs.map(() => 'stage_owner');
    kinds = refs.map(() => 'stage');
  } else if (patternId === 'fan_out_fan_in') {
    refs = [...pattern.lanes.map(item => item.laneRef), 'synthesis:migrated-fan-in'];
    slots = [...pattern.lanes.map(() => 'lane_owner'), 'fan_in_owner'];
    kinds = [...pattern.lanes.map(() => 'lane'), 'synthesis'];
  } else if (patternId === 'expert_pool') {
    refs = ['route:migrated-specialist'];
    slots = ['specialist'];
    kinds = ['route'];
  } else if (patternId === 'generator_validator') {
    refs = (pattern.attempts || []).map((_, index) => `attempt:${index + 1}`);
    slots = refs.map(() => 'generator');
    kinds = refs.map(() => 'attempt');
  } else if (patternId === 'supervisor') {
    refs = [...(pattern.tasks || []).map(item => item.taskRef), 'synthesis:migrated-supervisor'];
    slots = [...(pattern.tasks || []).map(() => 'worker'), 'supervisor'];
    kinds = [...(pattern.tasks || []).map(() => 'task'), 'synthesis'];
  } else {
    refs = (pattern.levels || []).map((item, index) => item.levelRef || `subtree:${index + 1}`);
    slots = refs.map((_, index) => (index === refs.length - 1 ? 'parent_lead' : 'child_lead'));
    kinds = refs.map(() => 'subtree');
  }
  if (!refs.length) refs = ['unit:migrated'];
  return refs
    .map((unitRef, index) => ({
      unitRef,
      unitKind: kinds[index] || kinds.at(-1) || 'stage',
      slotId: slots[index] || slots.at(-1) || 'stage_owner',
      inputRefs: index ? [`output:${refs[index - 1]}`] : ['input:migrated-v1'],
      declaredOutputRefs: index === refs.length - 1 ? outputs.slice(index) : [outputs[index]],
      state: 'pending',
      strategyEvidenceRefs: [],
    }))
    .filter(unit => unit.declaredOutputRefs.length);
}
function migrateV1ToV2(record, sourceRecordRef, records = registries()) {
  if (record.kind !== 'workflow-pattern-execution-record/v1')
    throw new Error('migration requires workflow-pattern-execution-record/v1');
  const kernel = records.kernels.kernels.find(item => item.kernelId === record.pattern.patternId);
  if (!kernel) throw new Error(`unknown v1 pattern: ${record.pattern.patternId}`);
  const assignments = kernel.responsibilitySlots.map(slot => ({
    slotId: slot.slotId,
    responsibilityClass: slot.responsibilityClass,
    assigneeRefs: ownersFor(record, slot.slotId),
  }));
  for (const assignment of assignments)
    if (!assignment.assigneeRefs.length)
      assignment.assigneeRefs = [`responsibility:require-context:${assignment.slotId}`];
  const executionUnits = unitsFor(record, kernel.kernelId);
  const outputs = executionUnits.flatMap(unit => unit.declaredOutputRefs);
  return {
    kind: 'workflow-pattern-execution-record/v2',
    schemaVersion: 2,
    status: 'report_only',
    authorityEffect: 'none',
    recordRef: `${record.patternExecutionRef}:migrated-v2`,
    objective: record.objective,
    pattern: {
      kernelId: kernel.kernelId,
      registryRef: KERNEL_REGISTRY_REF,
      configSchemaRef: kernel.configSchemaRef,
      semanticValidatorId: kernel.semanticValidatorId,
      config: configFor(kernel.kernelId, record.pattern),
      compositionModifiers: ['modifier:legacy-v1-compatibility'],
    },
    executionStrategy: {
      resolution: 'require_context',
      registryRef: STRATEGY_REGISTRY_REF,
      strategyId: null,
      executionSurfaceCategory: null,
      evidenceSchemaRef: null,
      capabilityEvidenceRefs: [],
      budget: null,
      evidence: null,
      missingContext: ['context:execution-strategy-not-provable-from-v1'],
    },
    responsibilityBindings: {
      profileRef: `responsibility-profile:migrated:${kernel.kernelId}/v1`,
      sourceKind: 'dynamic',
      assignments,
    },
    executionUnits,
    handoffs: [],
    outputAccounting: {
      policyId: kernel.outputAccounting.policyId,
      entries: outputs.map(outputRef => ({
        outputRef,
        state: 'present',
        presentEvidenceRef: `legacy-present:${outputRef}`,
      })),
      complete: true,
    },
    lifecycle: {
      selected: { state: 'selected', evidenceRefs: record.lifecycle.selected.evidenceRefs },
      activated: { state: 'not_reached', evidenceRefs: [] },
      completed: { state: 'not_reached', evidenceRefs: [] },
      accepted: { state: 'not_reached', evidenceRefs: [] },
      converged: { state: 'not_reached', evidenceRefs: [] },
    },
    validation: {
      validatorRef:
        assignments.find(item => item.slotId === 'validator')?.assigneeRefs[0] ||
        record.validation.validatorOwnerRef,
      candidateRefs: outputs,
      decision: 'pending',
      decisionEvidenceRefs: [],
    },
    deliveryResolution: {
      registryRef: DELIVERY_REGISTRY_REF,
      adapterId: kernel.baselineDeliveryAdapterId,
      resolvedParentChain: [kernel.baselineDeliveryAdapterId],
      executionSurfaceCategory: 'unresolved',
      candidateRefs: outputs,
      disposition: 'pending',
    },
    settlement: {
      resources: (record.settlement.resources || []).map(item => ({
        resourceRef: item.resourceRef,
        kind: item.kind,
        disposition: item.disposition,
        evidenceRef: item.receiptRef,
      })),
      overall: record.settlement.overall,
    },
    migration: {
      sourceRecordRef,
      sourceRecordDigest: sourceDigest(record),
      migrationId: 'workflow-pattern-v1-to-v2/v1',
    },
  };
}
function main(argv) {
  const args = argv.filter(arg => !arg.startsWith('--'));
  if (args.length !== 1) {
    process.stderr.write(
      'usage: migrate_workflow_pattern_execution_v1_to_v2.cjs [--pretty] <v1-record.json>\n',
    );
    return 2;
  }
  const file = path.resolve(args[0]);
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  const migrated = migrateV1ToV2(record, args[0]);
  process.stdout.write(`${JSON.stringify(migrated, null, argv.includes('--pretty') ? 2 : 0)}\n`);
  return 0;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { migrateV1ToV2, sourceDigest };

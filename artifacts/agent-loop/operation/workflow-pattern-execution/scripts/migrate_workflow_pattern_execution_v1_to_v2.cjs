#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  registries,
} = require('../../../../loop-architecture/package/workflow-pattern-registry-contract/scripts/check_workflow_pattern_registries.cjs');
const { checkRecordV1 } = require('./check_workflow_pattern_execution_record.cjs');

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
function isPortableSourceRecordRef(ref) {
  if (typeof ref !== 'string' || !ref) return false;
  if (
    ref.startsWith('/') ||
    ref.startsWith('~') ||
    /^[A-Za-z]:/.test(ref) ||
    ref.startsWith('\\\\') ||
    /^(?:file|local):/i.test(ref) ||
    ref.includes('\\')
  )
    return false;
  return !ref.split('#', 1)[0].split('/').includes('..');
}
function classifiedOutputState(record, outputRef) {
  const pattern = record.pattern || {};
  if (pattern.patternId === 'fan_out_fan_in') {
    const lane = (pattern.lanes || []).find(item => item.outputRef === outputRef);
    return (pattern.aggregation?.classifications || []).find(
      item => item.subjectRef === lane?.laneRef,
    )?.disposition;
  }
  if (pattern.patternId === 'generator_validator')
    return (pattern.attempts || []).find(item => item.candidateRef === outputRef)?.decision;
  if (pattern.patternId === 'supervisor')
    return (pattern.tasks || []).find(item => item.outputRef === outputRef)?.disposition;
  return null;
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
      supervisor: [pattern.aggregationOwnerRef || pattern.supervisorRef],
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
      terminalOutputRef: pattern.terminalOutputRef,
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
      selectedRouteReasonRef: pattern.candidates.find(
        item => item.specialistRef === pattern.selectedSpecialistRef,
      )?.routeReasonRef,
      rejectedCandidateReasons: pattern.candidates
        .filter(item => item.specialistRef !== pattern.selectedSpecialistRef)
        .map(item => ({
          capabilityRef: item.capabilityRef,
          reasonRef: item.routeReasonRef,
        })),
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
      frozenTaskSetRef: `task-set:migrated:${pattern.supervisorRef}`,
      discoveredTaskRefs: pattern.tasks.map(item => item.taskRef),
      aggregationOwnerRef: pattern.aggregationOwnerRef || pattern.supervisorRef,
    };
  return {
    maxDepth: pattern.maxDepth,
    maxChildren: pattern.maxChildrenPerParent,
    localSynthesisRequired: true,
    escalationPolicyRef: pattern.escalationPolicyRef,
  };
}
function unitsFor(record, patternId) {
  const pattern = record.pattern;
  if (patternId === 'pipeline') {
    return pattern.stages.map(item => ({
      unitRef: item.stageRef,
      unitKind: 'stage',
      slotId: 'stage_owner',
      inputRefs: item.inputRefs,
      declaredOutputRefs: [item.outputRef],
      state: 'pending',
      strategyEvidenceRefs: [],
    }));
  }
  if (patternId === 'fan_out_fan_in') {
    const lanes = pattern.lanes.map(item => ({
      unitRef: item.laneRef,
      unitKind: 'lane',
      slotId: 'lane_owner',
      inputRefs: [item.inputRef],
      declaredOutputRefs: [item.outputRef],
      state: 'pending',
      strategyEvidenceRefs: [],
    }));
    return [
      ...lanes,
      {
        unitRef: 'synthesis:migrated-fan-in',
        unitKind: 'synthesis',
        slotId: 'fan_in_owner',
        inputRefs: lanes.flatMap(item => item.declaredOutputRefs),
        declaredOutputRefs: [pattern.aggregation.synthesisOutputRef],
        state: 'pending',
        strategyEvidenceRefs: [],
      },
    ];
  }
  if (patternId === 'expert_pool')
    return [
      {
        unitRef: 'route:migrated-specialist',
        unitKind: 'route',
        slotId: 'specialist',
        inputRefs: ['input:migrated-v1'],
        declaredOutputRefs: [pattern.specialistOutputRef],
        state: 'pending',
        strategyEvidenceRefs: [],
      },
    ];
  if (patternId === 'generator_validator')
    return pattern.attempts.map((item, index) => ({
      unitRef: `attempt:${index + 1}`,
      unitKind: 'attempt',
      slotId: 'generator',
      inputRefs: index ? [pattern.attempts[index - 1].candidateRef] : ['input:migrated-v1'],
      declaredOutputRefs: [item.candidateRef],
      state: 'pending',
      strategyEvidenceRefs: [],
    }));
  if (patternId === 'supervisor') {
    const tasks = pattern.tasks.map(item => ({
      unitRef: item.taskRef,
      unitKind: 'task',
      slotId: 'worker',
      inputRefs: ['input:migrated-v1'],
      declaredOutputRefs: [item.outputRef],
      state: 'pending',
      strategyEvidenceRefs: [],
      assignmentEvidenceRef: item.assignmentRef,
      taskSetRef: `task-set:migrated:${pattern.supervisorRef}`,
    }));
    return [
      ...tasks,
      {
        unitRef: 'synthesis:migrated-supervisor',
        unitKind: 'synthesis',
        slotId: 'supervisor',
        inputRefs: tasks.flatMap(item => item.declaredOutputRefs),
        declaredOutputRefs: [pattern.synthesisOutputRef],
        state: 'pending',
        strategyEvidenceRefs: [],
      },
    ];
  }
  const levelByOwner = new Map(pattern.levels.map(item => [item.ownerRef, item]));
  return [...pattern.levels]
    .sort((left, right) => right.level - left.level)
    .map(item => ({
      unitRef: `subtree:${item.ownerRef}`,
      unitKind: 'subtree',
      slotId: item.parentOwnerRef === null ? 'parent_lead' : 'child_lead',
      inputRefs: item.childSynthesisRefs.length ? item.childSynthesisRefs : ['input:migrated-v1'],
      declaredOutputRefs: [item.localSynthesisRef],
      state: 'pending',
      strategyEvidenceRefs: [],
      parentUnitRef:
        item.parentOwnerRef === null
          ? null
          : `subtree:${levelByOwner.get(item.parentOwnerRef).ownerRef}`,
      depth: item.level,
      subareaRef: item.subareaRefs[0],
    }));
}
function handoffsFor(patternId, units) {
  if (patternId === 'pipeline')
    return units.slice(1).map((unit, index) => ({
      handoffRef: `handoff:migrated:pipeline:${index + 1}`,
      fromUnitRef: units[index].unitRef,
      toUnitRef: unit.unitRef,
      payloadRefs: units[index].declaredOutputRefs,
      state: 'acknowledged',
    }));
  if (patternId === 'fan_out_fan_in') {
    const synthesis = units.find(unit => unit.unitKind === 'synthesis');
    return units
      .filter(unit => unit.unitKind === 'lane')
      .map((unit, index) => ({
        handoffRef: `handoff:migrated:lane:${index + 1}:to-synthesis`,
        fromUnitRef: unit.unitRef,
        toUnitRef: synthesis.unitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  }
  if (patternId === 'supervisor') {
    const synthesis = units.find(unit => unit.unitKind === 'synthesis');
    return units
      .filter(unit => unit.unitKind === 'task')
      .map((unit, index) => ({
        handoffRef: `handoff:migrated:task:${index + 1}:to-synthesis`,
        fromUnitRef: unit.unitRef,
        toUnitRef: synthesis.unitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  }
  if (patternId === 'hierarchical_delegation')
    return units
      .filter(unit => unit.parentUnitRef !== null)
      .map((unit, index) => ({
        handoffRef: `handoff:migrated:subtree:${index + 1}:to-parent`,
        fromUnitRef: unit.unitRef,
        toUnitRef: unit.parentUnitRef,
        payloadRefs: unit.declaredOutputRefs,
        state: 'acknowledged',
      }));
  return [];
}
function migrateV1ToV2(record, sourceRecordRef, records = registries()) {
  if (record.kind !== 'workflow-pattern-execution-record/v1')
    throw new Error('migration requires workflow-pattern-execution-record/v1');
  if (!isPortableSourceRecordRef(sourceRecordRef))
    throw new Error('sourceRecordRef must be a portable tracked ref');
  const v1Findings = checkRecordV1(record);
  if (v1Findings.length)
    throw new Error(
      `v1 source validation failed: ${[...new Set(v1Findings.map(item => item.id))].join(', ')}`,
    );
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
  const offsets = new Map();
  for (const unit of executionUnits) {
    const assignees = assignments.find(item => item.slotId === unit.slotId).assigneeRefs;
    const offset = offsets.get(unit.slotId) || 0;
    unit.assigneeRef = assignees[offset % assignees.length];
    offsets.set(unit.slotId, offset + 1);
  }
  const outputs = executionUnits.flatMap(unit => unit.declaredOutputRefs);
  const declaredResources = (record.settlement.resources || []).map(item => ({
    resourceRef: item.resourceRef,
    kind: item.kind,
    ownerRef: item.ownerRef,
    expectedDisposition: item.disposition,
  }));
  const resourceUniverseRef = `${record.patternExecutionRef}:resource-universe:v1`;
  const resourceUniverseDigest = `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(declaredResources))
    .digest('hex')}`;
  const outputEntries = outputs.map(outputRef => {
    const index = record.completionEvidence.presentOutputRefs.indexOf(outputRef);
    if (index >= 0)
      return {
        outputRef,
        state: 'present',
        presentEvidenceRef: `${sourceRecordRef}#/completionEvidence/presentOutputRefs/${index}`,
      };
    const state = classifiedOutputState(record, outputRef);
    if (!state || !kernel.outputAccounting.classificationStates.includes(state))
      throw new Error(`v1 output cannot be represented by v2 accounting: ${outputRef}`);
    return {
      outputRef,
      state,
      classificationRef: `classification:${outputRef}:${state}`,
    };
  });
  const outputEntryByRef = new Map(outputEntries.map(entry => [entry.outputRef, entry]));
  for (const unit of executionUnits) {
    const unitEntries = unit.declaredOutputRefs.map(ref => outputEntryByRef.get(ref));
    unit.state = unitEntries.every(entry => entry?.state === 'present')
      ? 'completed'
      : 'classified';
  }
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
      capabilityEvidence: null,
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
    handoffs: handoffsFor(kernel.kernelId, executionUnits),
    outputAccounting: {
      policyId: kernel.outputAccounting.policyId,
      entries: outputEntries,
      complete: outputEntries.every(
        entry =>
          entry.state === 'present' ||
          kernel.outputAccounting.classificationStates.includes(entry.state),
      ),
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
      candidateRefs: record.validation.outputRefs,
      candidateDigest: record.validation.candidateDigest,
      criteriaRef: record.validation.criteriaRef,
      criteriaRevision: null,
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
      adapterId: kernel.baselineDeliveryAdapterId,
      resolvedParentChain: [kernel.baselineDeliveryAdapterId],
      executionSurfaceCategory: 'unresolved',
      candidateRefs: record.validation.outputRefs,
      candidateDigest: record.validation.candidateDigest,
      disposition: 'pending',
    },
    declaredResourceUniverse: {
      universeRef: resourceUniverseRef,
      bindingRef: `${sourceRecordRef}#/settlement/resources`,
      universeDigest: resourceUniverseDigest,
      resources: declaredResources,
    },
    settlement: {
      resourceUniverseRef,
      resourceUniverseDigest,
      resources: (record.settlement.resources || []).map(item => ({
        resourceRef: item.resourceRef,
        kind: item.kind,
        ownerRef: item.ownerRef,
        disposition: item.disposition,
        evidenceRef: item.receiptRef,
        ...(item.disposition === 'retained'
          ? {
              retainedReason: item.retainedReasonRef,
              wakeCondition: item.wakeConditionRef,
            }
          : {}),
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
module.exports = { isPortableSourceRecordRef, migrateV1ToV2, sourceDigest };

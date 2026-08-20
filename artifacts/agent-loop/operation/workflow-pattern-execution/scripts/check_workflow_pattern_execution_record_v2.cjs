#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  checkRegistries,
  registries,
  resolveSchemaRef,
} = require('../../../../loop-architecture/package/workflow-pattern-registry-contract/scripts/check_workflow_pattern_registries.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/workflow-pattern-execution-record-v2.schema.json'),
    'utf8',
  ),
);
const KERNEL_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/workflow-pattern-kernels.json';
const STRATEGY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/execution-strategies.json';
const DELIVERY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/delivery-adapters.json';

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}
function duplicateValues(values) {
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
function sameValues(a, b) {
  return JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
}
function schemaFindings(record) {
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(SCHEMA);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      `$${error.instancePath.replaceAll('/', '.')}`,
    ),
  );
}
function validateAgainstRef(value, ref, id, pointer) {
  try {
    const schema = resolveSchemaRef(ref);
    const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
    if (validate(value)) return [];
    return (validate.errors || []).map(error =>
      issue(
        id,
        error.message || 'referenced schema validation failed',
        `${pointer}${error.instancePath.replaceAll('/', '.')}`,
      ),
    );
  } catch (error) {
    return [issue(id, error.message, pointer)];
  }
}
function resolveAdapterChain(adapterId, delivery) {
  const byId = new Map((delivery.adapters || []).map(adapter => [adapter.adapterId, adapter]));
  const chain = [];
  const seen = new Set();
  let cursor = byId.get(adapterId);
  while (cursor) {
    if (seen.has(cursor.adapterId))
      throw new Error(`delivery adapter cycle at ${cursor.adapterId}`);
    seen.add(cursor.adapterId);
    chain.push(cursor);
    cursor = cursor.parentAdapterId ? byId.get(cursor.parentAdapterId) : null;
  }
  return chain;
}
function patternSpecificFindings(record, kernel) {
  const findings = [];
  const config = record.pattern.config || {};
  const units = record.executionUnits || [];
  if (kernel.kernelId === 'pipeline') {
    if (
      !sameValues(
        config.stages,
        units.filter(unit => unit.unitKind === 'stage').map(unit => unit.unitRef),
      )
    )
      findings.push(
        issue(
          'pipeline_stage_mismatch',
          'pipeline stages must equal ordered stage execution units',
          '$.executionUnits',
        ),
      );
  }
  if (kernel.kernelId === 'fan_out_fan_in') {
    const lanes = units.filter(unit => unit.unitKind === 'lane').map(unit => unit.unitRef);
    if (!sameValues(config.lanes, lanes) || !units.some(unit => unit.unitKind === 'synthesis'))
      findings.push(
        issue(
          'fan_out_shape_mismatch',
          'fan-out requires configured lanes and one synthesis unit',
          '$.executionUnits',
        ),
      );
  }
  if (
    kernel.kernelId === 'expert_pool' &&
    !config.candidateCapabilities.includes(config.selectedCapability)
  )
    findings.push(
      issue(
        'selected_capability_unknown',
        config.selectedCapability,
        '$.pattern.config.selectedCapability',
      ),
    );
  if (kernel.kernelId === 'generator_validator' && !units.some(unit => unit.unitKind === 'attempt'))
    findings.push(
      issue(
        'generator_attempt_missing',
        'generator-validator requires at least one attempt unit',
        '$.executionUnits',
      ),
    );
  if (kernel.kernelId === 'supervisor') {
    const tasks = units.filter(unit => unit.unitKind === 'task');
    if (tasks.length > config.taskCap)
      findings.push(
        issue(
          'supervisor_task_cap_exceeded',
          `${tasks.length} > ${config.taskCap}`,
          '$.executionUnits',
        ),
      );
  }
  if (
    kernel.kernelId === 'hierarchical_delegation' &&
    units.filter(unit => unit.unitKind === 'subtree').length < 2
  )
    findings.push(
      issue(
        'hierarchy_levels_missing',
        'hierarchy requires at least two subtree units',
        '$.executionUnits',
      ),
    );
  return findings;
}
function semanticFindings(record, records = registries()) {
  const findings = checkRegistries(records).map(item => ({ ...item, id: `registry_${item.id}` }));
  const kernel = records.kernels.kernels.find(item => item.kernelId === record.pattern?.kernelId);
  if (!kernel) {
    findings.push(
      issue(
        /(codex|orca|openai|claude|provider)/i.test(record.pattern?.kernelId || '')
          ? 'provider_as_pattern'
          : 'unknown_kernel',
        String(record.pattern?.kernelId),
        '$.pattern.kernelId',
      ),
    );
    return findings;
  }
  for (const field of ['configSchemaRef', 'semanticValidatorId'])
    if (record.pattern?.[field] !== kernel[field])
      findings.push(
        issue(
          'kernel_descriptor_mismatch',
          `${field} must resolve from the kernel registry`,
          `$.pattern.${field}`,
        ),
      );
  if (record.pattern?.registryRef !== KERNEL_REGISTRY_REF)
    findings.push(
      issue('kernel_registry_ref_mismatch', KERNEL_REGISTRY_REF, '$.pattern.registryRef'),
    );
  findings.push(
    ...validateAgainstRef(
      record.pattern?.config,
      kernel.configSchemaRef,
      'pattern_config_schema',
      '$.pattern.config',
    ),
  );
  findings.push(...patternSpecificFindings(record, kernel));

  const execution = record.executionStrategy || {};
  if (execution.registryRef !== STRATEGY_REGISTRY_REF)
    findings.push(
      issue(
        'strategy_registry_ref_mismatch',
        STRATEGY_REGISTRY_REF,
        '$.executionStrategy.registryRef',
      ),
    );
  if (execution.resolution === 'require_context') {
    if (
      !record.migration ||
      execution.strategyId !== null ||
      execution.evidence !== null ||
      !(execution.missingContext || []).length
    )
      findings.push(
        issue(
          'invalid_require_context',
          'require_context is migration-only and must retain missing context without fabricated strategy evidence',
          '$.executionStrategy',
        ),
      );
    for (const key of ['activated', 'completed', 'accepted', 'converged'])
      if (!['not_reached', 'blocked', 'failed'].includes(record.lifecycle?.[key]?.state))
        findings.push(
          issue('strategy_unproven_lifecycle', `${key} cannot be positive`, `$.lifecycle.${key}`),
        );
  } else {
    const strategy = records.strategies.strategies.find(
      item => item.strategyId === execution.strategyId,
    );
    if (!strategy)
      findings.push(
        issue(
          'unknown_execution_strategy',
          String(execution.strategyId),
          '$.executionStrategy.strategyId',
        ),
      );
    else {
      if (!strategy.supportedKernelIds.includes(kernel.kernelId))
        findings.push(
          issue(
            'strategy_kernel_mismatch',
            `${strategy.strategyId} does not support ${kernel.kernelId}`,
            '$.executionStrategy',
          ),
        );
      if (
        execution.executionSurfaceCategory !== strategy.executionSurfaceCategory ||
        execution.evidenceSchemaRef !== strategy.evidenceSchemaRef
      )
        findings.push(
          issue(
            'strategy_descriptor_mismatch',
            'surface and evidence schema must resolve from selected strategy',
            '$.executionStrategy',
          ),
        );
      findings.push(
        ...validateAgainstRef(
          execution.evidence,
          strategy.evidenceSchemaRef,
          'strategy_evidence_schema',
          '$.executionStrategy.evidence',
        ),
      );
      for (const field of ['maxExecutionUnits', 'maxConcurrentUnits', 'maxRetries'])
        if (
          !Number.isInteger(execution.budget?.[field]) ||
          execution.budget[field] > strategy.budgets[field]
        )
          findings.push(
            issue('strategy_budget_exceeded', field, `$.executionStrategy.budget.${field}`),
          );
      if ((record.executionUnits || []).length > Number(execution.budget?.maxExecutionUnits))
        findings.push(
          issue(
            'execution_unit_budget_exceeded',
            'execution units exceed selected strategy budget',
            '$.executionUnits',
          ),
        );
    }
  }

  const assignments = record.responsibilityBindings?.assignments || [];
  const assignmentBySlot = new Map(assignments.map(item => [item.slotId, item]));
  for (const duplicate of duplicateValues(assignments.map(item => item.slotId)))
    findings.push(
      issue('duplicate_slot_assignment', duplicate, '$.responsibilityBindings.assignments'),
    );
  for (const slot of kernel.responsibilitySlots) {
    const binding = assignmentBySlot.get(slot.slotId);
    const count = binding?.assigneeRefs?.length || 0;
    if (!binding || binding.responsibilityClass !== slot.responsibilityClass)
      findings.push(
        issue('responsibility_slot_mismatch', slot.slotId, '$.responsibilityBindings.assignments'),
      );
    const validCount =
      slot.cardinality === 'exactly_one'
        ? count === 1
        : slot.cardinality === 'two_or_more'
          ? count >= 2
          : count >= 1;
    if (!validCount)
      findings.push(
        issue(
          'responsibility_cardinality_mismatch',
          slot.slotId,
          '$.responsibilityBindings.assignments',
        ),
      );
    for (const other of slot.separateFromSlotIds) {
      const overlap = (binding?.assigneeRefs || []).filter(ref =>
        (assignmentBySlot.get(other)?.assigneeRefs || []).includes(ref),
      );
      if (overlap.length)
        findings.push(
          issue(
            'responsibility_separation_violation',
            `${slot.slotId}/${other}: ${overlap.join(', ')}`,
            '$.responsibilityBindings.assignments',
          ),
        );
    }
  }
  for (const assignment of assignments)
    if (!kernel.responsibilitySlots.some(slot => slot.slotId === assignment.slotId))
      findings.push(
        issue(
          'unknown_responsibility_slot',
          assignment.slotId,
          '$.responsibilityBindings.assignments',
        ),
      );
  if (record.responsibilityBindings?.sourceKind === 'registered') {
    const profile = records.responsibilities.profiles.find(
      item => item.profileId === record.responsibilityBindings.profileRef,
    );
    if (!profile || profile.kernelId !== kernel.kernelId) {
      findings.push(
        issue(
          'unresolved_registered_responsibility_profile',
          record.responsibilityBindings.profileRef,
          '$.responsibilityBindings.profileRef',
        ),
      );
    } else {
      const observed = assignments.map(item => ({
        slotId: item.slotId,
        assigneeRefs: item.assigneeRefs,
      }));
      if (JSON.stringify(observed) !== JSON.stringify(profile.bindings)) {
        findings.push(
          issue(
            'registered_responsibility_profile_mismatch',
            'registered assignments must equal the resolved profile',
            '$.responsibilityBindings.assignments',
          ),
        );
      }
    }
  }
  const unitRefs = (record.executionUnits || []).map(unit => unit.unitRef);
  for (const duplicate of duplicateValues(unitRefs))
    findings.push(issue('duplicate_execution_unit', duplicate, '$.executionUnits'));
  const unitByRef = new Map((record.executionUnits || []).map(unit => [unit.unitRef, unit]));
  for (const duplicate of duplicateValues((record.handoffs || []).map(item => item.handoffRef)))
    findings.push(issue('duplicate_handoff', duplicate, '$.handoffs'));
  for (const handoff of record.handoffs || []) {
    const source = unitByRef.get(handoff.fromUnitRef);
    if (!source || !unitByRef.has(handoff.toUnitRef) || handoff.fromUnitRef === handoff.toUnitRef)
      findings.push(issue('invalid_handoff_endpoint', handoff.handoffRef, '$.handoffs'));
    else if (!(handoff.payloadRefs || []).every(ref => source.declaredOutputRefs.includes(ref)))
      findings.push(issue('handoff_payload_mismatch', handoff.handoffRef, '$.handoffs'));
  }
  for (const unit of record.executionUnits || [])
    if (!assignmentBySlot.has(unit.slotId))
      findings.push(
        issue('unit_unbound_slot', `${unit.unitRef}:${unit.slotId}`, '$.executionUnits'),
      );

  const declaredOutputs = (record.executionUnits || []).flatMap(
    unit => unit.declaredOutputRefs || [],
  );
  for (const duplicate of duplicateValues(declaredOutputs))
    findings.push(issue('duplicate_declared_output', duplicate, '$.executionUnits'));
  const entries = record.outputAccounting?.entries || [];
  if (
    !sameValues(
      declaredOutputs,
      entries.map(entry => entry.outputRef),
    )
  )
    findings.push(
      issue(
        'output_accounting_mismatch',
        'every declared output must have exactly one accounting entry',
        '$.outputAccounting.entries',
      ),
    );
  if (record.outputAccounting?.policyId !== kernel.outputAccounting.policyId)
    findings.push(
      issue(
        'output_policy_mismatch',
        kernel.outputAccounting.policyId,
        '$.outputAccounting.policyId',
      ),
    );
  for (const entry of entries) {
    if (entry.state === 'present') {
      if (!entry.presentEvidenceRef || entry.classificationRef)
        findings.push(
          issue('invalid_present_output', entry.outputRef, '$.outputAccounting.entries'),
        );
    } else {
      if (
        entry.presentEvidenceRef ||
        entry.classificationRef !== `classification:${entry.outputRef}:${entry.state}`
      )
        findings.push(
          issue(
            'fabricated_or_invalid_classification',
            entry.outputRef,
            '$.outputAccounting.entries',
          ),
        );
      if (!kernel.outputAccounting.classificationStates.includes(entry.state))
        findings.push(
          issue(
            'classification_not_allowed_for_kernel',
            `${kernel.kernelId}:${entry.state}`,
            '$.outputAccounting.entries',
          ),
        );
    }
  }
  if (
    record.outputAccounting?.complete !==
    entries.every(
      entry =>
        entry.state === 'present' ||
        kernel.outputAccounting.classificationStates.includes(entry.state),
    )
  )
    findings.push(
      issue(
        'output_complete_flag_mismatch',
        'complete must reflect state-conditional accounting',
        '$.outputAccounting.complete',
      ),
    );

  const lifecycle = record.lifecycle || {};
  const order = ['selected', 'activated', 'completed', 'accepted', 'converged'];
  let predecessorReached = true;
  for (const key of order) {
    const positive = lifecycle[key]?.state === key;
    if (positive && (!predecessorReached || !(lifecycle[key]?.evidenceRefs || []).length))
      findings.push(issue('non_monotonic_lifecycle', key, `$.lifecycle.${key}`));
    predecessorReached = predecessorReached && positive;
  }
  const accountingByOutput = new Map(entries.map(entry => [entry.outputRef, entry]));
  for (const lifecycleState of ['completed', 'accepted', 'converged']) {
    if (
      kernel.outputAccounting.requiresPresentOutputFor.includes(lifecycleState) &&
      lifecycle[lifecycleState]?.state === lifecycleState &&
      entries.some(entry => entry.state !== 'present')
    )
      findings.push(
        issue(
          'classified_output_cannot_satisfy_lifecycle',
          `${kernel.kernelId}:${lifecycleState}`,
          `$.lifecycle.${lifecycleState}`,
        ),
      );
  }
  if (kernel.outputAccounting.requiresPresentOutputFor.includes('synthesis')) {
    const classifiedSynthesis = (record.executionUnits || [])
      .filter(unit => unit.unitKind === 'synthesis')
      .flatMap(unit => unit.declaredOutputRefs)
      .filter(ref => accountingByOutput.get(ref)?.state !== 'present');
    if (classifiedSynthesis.length)
      findings.push(
        issue(
          'synthesis_output_must_be_present',
          classifiedSynthesis.join(', '),
          '$.outputAccounting.entries',
        ),
      );
  }
  if (
    kernel.kernelId === 'hierarchical_delegation' &&
    (record.executionUnits || [])
      .filter(unit => unit.unitKind === 'subtree')
      .flatMap(unit => unit.declaredOutputRefs)
      .some(ref => accountingByOutput.get(ref)?.state !== 'present')
  )
    findings.push(
      issue(
        'hierarchy_synthesis_output_must_be_present',
        'every local and root synthesis output must be present',
        '$.outputAccounting.entries',
      ),
    );
  if (lifecycle.completed?.state === 'completed' && !record.outputAccounting?.complete)
    findings.push(
      issue(
        'completion_without_accounting',
        'completed requires complete output accounting',
        '$.lifecycle.completed',
      ),
    );
  const validatorAssignment = assignmentBySlot.get('validator')?.assigneeRefs || [];
  if (validatorAssignment.length && !validatorAssignment.includes(record.validation?.validatorRef))
    findings.push(
      issue(
        'validator_binding_mismatch',
        record.validation?.validatorRef,
        '$.validation.validatorRef',
      ),
    );
  if (
    record.validation?.decision === 'accepted' &&
    (!(record.validation.decisionEvidenceRefs || []).length ||
      lifecycle.accepted?.state !== 'accepted')
  )
    findings.push(
      issue(
        'acceptance_without_validation_evidence',
        'accepted lifecycle requires accepted validator evidence',
        '$.validation',
      ),
    );
  if (lifecycle.accepted?.state === 'accepted' && record.validation?.decision !== 'accepted')
    findings.push(
      issue(
        'lifecycle_acceptance_without_validation',
        'accepted lifecycle requires accepted validation',
        '$.lifecycle.accepted',
      ),
    );

  if (record.deliveryResolution?.registryRef !== DELIVERY_REGISTRY_REF)
    findings.push(
      issue(
        'delivery_registry_ref_mismatch',
        DELIVERY_REGISTRY_REF,
        '$.deliveryResolution.registryRef',
      ),
    );
  const adapter = records.delivery.adapters.find(
    item => item.adapterId === record.deliveryResolution?.adapterId,
  );
  if (!adapter)
    findings.push(
      issue(
        'unknown_delivery_adapter',
        String(record.deliveryResolution?.adapterId),
        '$.deliveryResolution.adapterId',
      ),
    );
  else {
    if (adapter.kernelId !== kernel.kernelId)
      findings.push(
        issue(
          'delivery_adapter_kernel_mismatch',
          `${adapter.kernelId} != ${kernel.kernelId}`,
          '$.deliveryResolution.adapterId',
        ),
      );
    let chain = [];
    try {
      chain = resolveAdapterChain(adapter.adapterId, records.delivery);
    } catch (error) {
      findings.push(
        issue('delivery_adapter_cycle', error.message, '$.deliveryResolution.adapterId'),
      );
    }
    const chainIds = chain.map(item => item.adapterId);
    if (
      !sameValues(chainIds, record.deliveryResolution.resolvedParentChain) ||
      chainIds[0] !== record.deliveryResolution.resolvedParentChain?.[0]
    )
      findings.push(
        issue(
          'delivery_parent_chain_mismatch',
          chainIds.join(' -> '),
          '$.deliveryResolution.resolvedParentChain',
        ),
      );
    if (
      execution.resolution === 'selected' &&
      adapter.executionSurfaceCategory !== 'any' &&
      adapter.executionSurfaceCategory !== execution.executionSurfaceCategory
    )
      findings.push(
        issue(
          'delivery_adapter_surface_mismatch',
          `${adapter.executionSurfaceCategory} != ${execution.executionSurfaceCategory}`,
          '$.deliveryResolution.executionSurfaceCategory',
        ),
      );
    if (
      execution.resolution === 'selected' &&
      record.deliveryResolution.executionSurfaceCategory !== execution.executionSurfaceCategory
    )
      findings.push(
        issue(
          'delivery_resolution_surface_mismatch',
          'delivery must bind selected strategy surface',
          '$.deliveryResolution.executionSurfaceCategory',
        ),
      );
  }
  if (!sameValues(record.deliveryResolution?.candidateRefs, record.validation?.candidateRefs))
    findings.push(
      issue(
        'delivery_candidate_identity_mismatch',
        'delivery must preserve validated candidate refs',
        '$.deliveryResolution.candidateRefs',
      ),
    );
  if (
    lifecycle.converged?.state === 'converged' &&
    (record.settlement?.overall !== 'settled' ||
      record.deliveryResolution?.disposition !== 'delivered')
  )
    findings.push(
      issue(
        'convergence_without_settlement',
        'convergence requires delivered identity and settled resources',
        '$.lifecycle.converged',
      ),
    );
  return findings;
}
function checkRecordV2(record, records = registries()) {
  return [...schemaFindings(record), ...semanticFindings(record, records)].sort((a, b) =>
    `${a.pointer}:${a.id}:${a.reason}`.localeCompare(`${b.pointer}:${b.id}:${b.reason}`),
  );
}
function reportForV2(file, record, records = registries()) {
  const findings = checkRecordV2(record, records);
  return {
    kind: 'workflow-pattern-execution-check-report/v2',
    status: 'report_only',
    authorityEffect: 'none',
    file,
    readable: true,
    executable: findings.length === 0 && record.executionStrategy?.resolution === 'selected',
    acceptedAsEvidence: findings.length === 0,
    kernelId: record.pattern?.kernelId || null,
    strategyId: record.executionStrategy?.strategyId || null,
    findings,
  };
}
module.exports = { checkRecordV2, reportForV2, resolveAdapterChain };

#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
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
function sameOrder(a, b) {
  return JSON.stringify(a || []) === JSON.stringify(b || []);
}
function digestRefs(refs) {
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(refs || []))
    .digest('hex')}`;
}
function requireCanonicalTerminalCandidate(record, candidateRefs, id, reason, pointer) {
  if (
    !sameOrder(record.validation?.candidateRefs, candidateRefs) ||
    !sameOrder(record.deliveryResolution?.candidateRefs, candidateRefs)
  )
    return [issue(id, reason, pointer)];
  return [];
}
function semanticIdentityEntries(record) {
  const entries = [];
  const add = (identityClass, value, pointer) => {
    if (typeof value === 'string' && value) entries.push({ identityClass, value, pointer });
  };
  const addMany = (identityClass, values, pointer) => {
    for (const [index, value] of (values || []).entries())
      add(identityClass, value, `${pointer}.${index}`);
  };

  add('record_ref', record.recordRef, '$.recordRef');
  for (const field of ['objectiveRef', 'objectiveRevision', 'phaseRef', 'phaseRevision'])
    add('objective_ref', record.objective?.[field], `$.objective.${field}`);

  add('kernel_id', record.pattern?.kernelId, '$.pattern.kernelId');
  add('registry_id', record.pattern?.registryRef, '$.pattern.registryRef');
  add('schema_ref', record.pattern?.configSchemaRef, '$.pattern.configSchemaRef');
  add(
    'semantic_validator_id',
    record.pattern?.semanticValidatorId,
    '$.pattern.semanticValidatorId',
  );
  addMany(
    'composition_modifier_id',
    record.pattern?.compositionModifiers,
    '$.pattern.compositionModifiers',
  );
  const config = record.pattern?.config || {};
  addMany('unit_ref', config.stages, '$.pattern.config.stages');
  add('output_ref', config.terminalOutputRef, '$.pattern.config.terminalOutputRef');
  add('policy_id', config.stopPolicy, '$.pattern.config.stopPolicy');
  addMany('unit_ref', config.lanes, '$.pattern.config.lanes');
  add('policy_id', config.aggregationRule, '$.pattern.config.aggregationRule');
  addMany('capability_id', config.candidateCapabilities, '$.pattern.config.candidateCapabilities');
  add('capability_id', config.selectedCapability, '$.pattern.config.selectedCapability');
  add('route_ref', config.selectedRouteReasonRef, '$.pattern.config.selectedRouteReasonRef');
  for (const [index, reason] of (config.rejectedCandidateReasons || []).entries()) {
    add(
      'capability_id',
      reason.capabilityRef,
      `$.pattern.config.rejectedCandidateReasons.${index}.capabilityRef`,
    );
    add(
      'route_ref',
      reason.reasonRef,
      `$.pattern.config.rejectedCandidateReasons.${index}.reasonRef`,
    );
  }
  add('policy_id', config.fallbackPolicy, '$.pattern.config.fallbackPolicy');
  add('criteria_ref', config.criteriaRef, '$.pattern.config.criteriaRef');
  add(
    'policy_id',
    config.unchangedFingerprintPolicy,
    '$.pattern.config.unchangedFingerprintPolicy',
  );
  add('assignment_ref', config.assignmentRuleRef, '$.pattern.config.assignmentRuleRef');
  add('policy_id', config.interruptionPolicy, '$.pattern.config.interruptionPolicy');
  add('task_set_ref', config.frozenTaskSetRef, '$.pattern.config.frozenTaskSetRef');
  addMany('task_ref', config.discoveredTaskRefs, '$.pattern.config.discoveredTaskRefs');
  add('owner_ref', config.aggregationOwnerRef, '$.pattern.config.aggregationOwnerRef');
  add('policy_id', config.escalationPolicyRef, '$.pattern.config.escalationPolicyRef');

  const strategy = record.executionStrategy || {};
  add('registry_id', strategy.registryRef, '$.executionStrategy.registryRef');
  add('strategy_id', strategy.strategyId, '$.executionStrategy.strategyId');
  add(
    'execution_surface_id',
    strategy.executionSurfaceCategory,
    '$.executionStrategy.executionSurfaceCategory',
  );
  add('schema_ref', strategy.evidenceSchemaRef, '$.executionStrategy.evidenceSchemaRef');
  addMany(
    'capability_ref',
    strategy.capabilityEvidenceRefs,
    '$.executionStrategy.capabilityEvidenceRefs',
  );
  addMany('context_ref', strategy.missingContext, '$.executionStrategy.missingContext');
  const strategyEvidence = strategy.evidence || {};
  addMany(
    'runtime_receipt_ref',
    strategyEvidence.commandReceiptRefs,
    '$.executionStrategy.evidence.commandReceiptRefs',
  );
  addMany(
    'runtime_output_digest_ref',
    strategyEvidence.outputDigestRefs,
    '$.executionStrategy.evidence.outputDigestRefs',
  );
  addMany(
    'runtime_receipt_ref',
    strategyEvidence.delegationReceiptRefs,
    '$.executionStrategy.evidence.delegationReceiptRefs',
  );
  addMany(
    'runtime_receipt_ref',
    strategyEvidence.resultReceiptRefs,
    '$.executionStrategy.evidence.resultReceiptRefs',
  );
  addMany(
    'runtime_receipt_ref',
    strategyEvidence.settlementReceiptRefs,
    '$.executionStrategy.evidence.settlementReceiptRefs',
  );
  const receiptFields = [
    ['unit_ref', 'unitRef'],
    ['owner_ref', 'ownerRef'],
    ['runtime_task_ref', 'taskRef'],
    ['runtime_dispatch_ref', 'dispatchRef'],
    ['runtime_worker_ref', 'workerRef'],
    ['runtime_terminal_ref', 'terminalRef'],
    ['runtime_receipt_ref', 'taskAcknowledgementRef'],
    ['runtime_receipt_ref', 'outputDeliveryRef'],
    ['runtime_receipt_ref', 'workerDoneAcceptanceRef'],
    ['runtime_receipt_ref', 'dispatchClosureRef'],
    ['runtime_receipt_ref', 'terminalDispositionRef'],
  ];
  for (const [index, receipt] of (strategyEvidence.unitReceipts || []).entries()) {
    for (const [identityClass, field] of receiptFields)
      add(
        identityClass,
        receipt[field],
        `$.executionStrategy.evidence.unitReceipts.${index}.${field}`,
      );
    addMany(
      'runtime_claim_ref',
      receipt.claimRefs,
      `$.executionStrategy.evidence.unitReceipts.${index}.claimRefs`,
    );
    addMany(
      'runtime_receipt_ref',
      receipt.claimDispositionRefs,
      `$.executionStrategy.evidence.unitReceipts.${index}.claimDispositionRefs`,
    );
  }

  add(
    'profile_id',
    record.responsibilityBindings?.profileRef,
    '$.responsibilityBindings.profileRef',
  );
  for (const [index, assignment] of (record.responsibilityBindings?.assignments || []).entries()) {
    add('slot_id', assignment.slotId, `$.responsibilityBindings.assignments.${index}.slotId`);
    add(
      'responsibility_class_id',
      assignment.responsibilityClass,
      `$.responsibilityBindings.assignments.${index}.responsibilityClass`,
    );
    addMany(
      'assignee_ref',
      assignment.assigneeRefs,
      `$.responsibilityBindings.assignments.${index}.assigneeRefs`,
    );
  }

  for (const [index, unit] of (record.executionUnits || []).entries()) {
    const pointer = `$.executionUnits.${index}`;
    add('unit_ref', unit.unitRef, `${pointer}.unitRef`);
    add('unit_kind_id', unit.unitKind, `${pointer}.unitKind`);
    add('slot_id', unit.slotId, `${pointer}.slotId`);
    add('assignee_ref', unit.assigneeRef, `${pointer}.assigneeRef`);
    addMany('input_ref', unit.inputRefs, `${pointer}.inputRefs`);
    addMany('output_ref', unit.declaredOutputRefs, `${pointer}.declaredOutputRefs`);
    addMany('strategy_evidence_ref', unit.strategyEvidenceRefs, `${pointer}.strategyEvidenceRefs`);
    add('candidate_digest', unit.candidateDigest, `${pointer}.candidateDigest`);
    add('fingerprint_ref', unit.fingerprintRef, `${pointer}.fingerprintRef`);
    add('criteria_revision', unit.criteriaRevision, `${pointer}.criteriaRevision`);
    // validatorEvidenceRefs are external validation evidence, not candidate-owned identities.
    add('assignment_ref', unit.assignmentEvidenceRef, `${pointer}.assignmentEvidenceRef`);
    add('task_set_ref', unit.taskSetRef, `${pointer}.taskSetRef`);
    add('parent_unit_ref', unit.parentUnitRef, `${pointer}.parentUnitRef`);
    add('subarea_ref', unit.subareaRef, `${pointer}.subareaRef`);
  }
  for (const [index, handoff] of (record.handoffs || []).entries()) {
    const pointer = `$.handoffs.${index}`;
    add('handoff_ref', handoff.handoffRef, `${pointer}.handoffRef`);
    add('unit_ref', handoff.fromUnitRef, `${pointer}.fromUnitRef`);
    add('unit_ref', handoff.toUnitRef, `${pointer}.toUnitRef`);
    addMany('handoff_payload_ref', handoff.payloadRefs, `${pointer}.payloadRefs`);
  }

  add('policy_id', record.outputAccounting?.policyId, '$.outputAccounting.policyId');
  for (const [index, entry] of (record.outputAccounting?.entries || []).entries()) {
    const pointer = `$.outputAccounting.entries.${index}`;
    add('output_ref', entry.outputRef, `${pointer}.outputRef`);
    add('output_evidence_ref', entry.presentEvidenceRef, `${pointer}.presentEvidenceRef`);
    add('classification_ref', entry.classificationRef, `${pointer}.classificationRef`);
  }
  for (const slot of ['selected', 'activated', 'completed', 'converged'])
    addMany(
      'lifecycle_evidence_ref',
      record.lifecycle?.[slot]?.evidenceRefs,
      `$.lifecycle.${slot}.evidenceRefs`,
    );

  add('validator_ref', record.validation?.validatorRef, '$.validation.validatorRef');
  addMany('candidate_ref', record.validation?.candidateRefs, '$.validation.candidateRefs');
  add('candidate_digest', record.validation?.candidateDigest, '$.validation.candidateDigest');
  add('criteria_ref', record.validation?.criteriaRef, '$.validation.criteriaRef');
  add('criteria_revision', record.validation?.criteriaRevision, '$.validation.criteriaRevision');
  addMany(
    'independent_owner_ref',
    record.validation?.independentFromRefs,
    '$.validation.independentFromRefs',
  );
  // decisionEvidence and accepted lifecycle evidence are external validation evidence.

  add('registry_id', record.deliveryResolution?.registryRef, '$.deliveryResolution.registryRef');
  add('delivery_id', record.deliveryResolution?.adapterId, '$.deliveryResolution.adapterId');
  addMany(
    'parent_chain_id',
    record.deliveryResolution?.resolvedParentChain,
    '$.deliveryResolution.resolvedParentChain',
  );
  add(
    'execution_surface_id',
    record.deliveryResolution?.executionSurfaceCategory,
    '$.deliveryResolution.executionSurfaceCategory',
  );
  addMany(
    'candidate_ref',
    record.deliveryResolution?.candidateRefs,
    '$.deliveryResolution.candidateRefs',
  );
  add(
    'candidate_digest',
    record.deliveryResolution?.candidateDigest,
    '$.deliveryResolution.candidateDigest',
  );

  const universe = record.declaredResourceUniverse || {};
  add('resource_universe_ref', universe.universeRef, '$.declaredResourceUniverse.universeRef');
  add('resource_binding_ref', universe.bindingRef, '$.declaredResourceUniverse.bindingRef');
  add(
    'resource_universe_digest',
    universe.universeDigest,
    '$.declaredResourceUniverse.universeDigest',
  );
  for (const [index, resource] of (universe.resources || []).entries()) {
    const pointer = `$.declaredResourceUniverse.resources.${index}`;
    add('resource_ref', resource.resourceRef, `${pointer}.resourceRef`);
    add('resource_kind_id', resource.kind, `${pointer}.kind`);
    add('owner_ref', resource.ownerRef, `${pointer}.ownerRef`);
  }
  add(
    'resource_universe_ref',
    record.settlement?.resourceUniverseRef,
    '$.settlement.resourceUniverseRef',
  );
  add(
    'resource_universe_digest',
    record.settlement?.resourceUniverseDigest,
    '$.settlement.resourceUniverseDigest',
  );
  for (const [index, resource] of (record.settlement?.resources || []).entries()) {
    const pointer = `$.settlement.resources.${index}`;
    add('resource_ref', resource.resourceRef, `${pointer}.resourceRef`);
    add('resource_kind_id', resource.kind, `${pointer}.kind`);
    add('owner_ref', resource.ownerRef, `${pointer}.ownerRef`);
    add('settlement_evidence_ref', resource.evidenceRef, `${pointer}.evidenceRef`);
    add('retained_reason_ref', resource.retainedReason, `${pointer}.retainedReason`);
    add('wake_condition_ref', resource.wakeCondition, `${pointer}.wakeCondition`);
  }
  add('migration_ref', record.migration?.sourceRecordRef, '$.migration.sourceRecordRef');
  add('migration_digest', record.migration?.sourceRecordDigest, '$.migration.sourceRecordDigest');
  add('migration_id', record.migration?.migrationId, '$.migration.migrationId');
  return entries;
}
function isPortableTrackedRef(ref) {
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
  const pathPart = ref.split('#', 1)[0];
  return !pathPart.split('/').includes('..');
}
function portableTrackedRefFindings(value, pointer = '$', key = '') {
  if (Array.isArray(value))
    return value.flatMap((item, index) =>
      portableTrackedRefFindings(item, `${pointer}.${index}`, key),
    );
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([childKey, childValue]) =>
      portableTrackedRefFindings(childValue, `${pointer}.${childKey}`, childKey),
    );
  if (typeof value === 'string' && /Refs?$/.test(key) && !isPortableTrackedRef(value))
    return [
      issue(
        'non_portable_tracked_ref',
        'tracked refs must not use absolute, tilde-user, Windows absolute/UNC/drive-relative, file:, local:, backslash, or traversing identities',
        pointer,
      ),
    ];
  return [];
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
  const handoffs = record.handoffs || [];
  if (kernel.kernelId === 'pipeline') {
    const stages = units.filter(unit => unit.unitKind === 'stage');
    const stageOutputs = new Set(stages.flatMap(unit => unit.declaredOutputRefs));
    if (
      !sameOrder(
        config.stages,
        stages.map(unit => unit.unitRef),
      ) ||
      stages.length !== units.length
    )
      findings.push(
        issue(
          'pipeline_stage_mismatch',
          'pipeline stages must equal ordered stage execution units',
          '$.executionUnits',
        ),
      );
    for (const [index, stage] of stages.entries()) {
      if (index === 0) {
        if (!stage.inputRefs.length || stage.inputRefs.some(ref => stageOutputs.has(ref)))
          findings.push(
            issue(
              'pipeline_first_stage_input_mismatch',
              'first stage must consume external input rather than a stage output',
              `$.executionUnits.${index}.inputRefs`,
            ),
          );
      } else if (!sameOrder(stage.inputRefs, stages[index - 1].declaredOutputRefs)) {
        findings.push(
          issue(
            'pipeline_edge_mismatch',
            `${stages[index - 1].unitRef}->${stage.unitRef}`,
            `$.executionUnits.${index}.inputRefs`,
          ),
        );
      }
    }
    const expected = stages.slice(1).map((stage, index) => ({
      from: stages[index].unitRef,
      to: stage.unitRef,
      payload: stages[index].declaredOutputRefs,
      state: 'acknowledged',
    }));
    const observed = handoffs.map(item => ({
      from: item.fromUnitRef,
      to: item.toUnitRef,
      payload: item.payloadRefs,
      state: item.state,
    }));
    if (!sameOrder(expected, observed))
      findings.push(
        issue(
          'pipeline_handoff_topology_mismatch',
          'pipeline handoffs must be acknowledged ordered adjacent stage edges',
          '$.handoffs',
        ),
      );
    const finalOutputRefs = stages.at(-1)?.declaredOutputRefs || [];
    if (
      finalOutputRefs.length !== 1 ||
      config.terminalOutputRef !== finalOutputRefs[0] ||
      !sameOrder(record.validation?.candidateRefs, [config.terminalOutputRef]) ||
      !sameOrder(record.deliveryResolution?.candidateRefs, [config.terminalOutputRef])
    )
      findings.push(
        issue(
          'pipeline_terminal_output_mismatch',
          'pipeline validation and delivery must bind only the final ordered stage output',
          '$.pattern.config.terminalOutputRef',
        ),
      );
  }
  if (kernel.kernelId === 'fan_out_fan_in') {
    const laneUnits = units.filter(unit => unit.unitKind === 'lane');
    const synthesisUnits = units.filter(unit => unit.unitKind === 'synthesis');
    if (
      !sameOrder(
        config.lanes,
        laneUnits.map(unit => unit.unitRef),
      ) ||
      synthesisUnits.length !== 1 ||
      laneUnits.length + 1 !== units.length
    )
      findings.push(
        issue(
          'fan_out_shape_mismatch',
          'fan-out requires configured lanes and one synthesis unit',
          '$.executionUnits',
        ),
      );
    const sharedInput = laneUnits[0]?.inputRefs || [];
    if (
      !sharedInput.length ||
      laneUnits.some(unit => !sameOrder(unit.inputRefs, sharedInput)) ||
      sharedInput.some(ref => laneUnits.some(unit => unit.declaredOutputRefs.includes(ref)))
    )
      findings.push(
        issue(
          'fan_out_shared_input_mismatch',
          'every lane must consume the same immutable non-lane input',
          '$.executionUnits',
        ),
      );
    const laneOutputs = laneUnits.flatMap(unit => unit.declaredOutputRefs);
    if (!sameOrder(synthesisUnits[0]?.inputRefs, laneOutputs))
      findings.push(
        issue(
          'fan_in_input_mismatch',
          'synthesis must consume every lane output directly',
          '$.executionUnits',
        ),
      );
    const expected = laneUnits.map(unit => ({
      from: unit.unitRef,
      to: synthesisUnits[0]?.unitRef,
      payload: unit.declaredOutputRefs,
      state: 'acknowledged',
    }));
    const observed = handoffs.map(item => ({
      from: item.fromUnitRef,
      to: item.toUnitRef,
      payload: item.payloadRefs,
      state: item.state,
    }));
    if (!sameOrder(expected, observed))
      findings.push(
        issue(
          'fan_out_handoff_topology_mismatch',
          'fan-out handoffs must be acknowledged independent lane-to-synthesis edges only',
          '$.handoffs',
        ),
      );
    findings.push(
      ...requireCanonicalTerminalCandidate(
        record,
        synthesisUnits[0]?.declaredOutputRefs || [],
        'fan_out_terminal_output_mismatch',
        'fan-out validation and delivery must bind only the synthesis output',
        '$.validation.candidateRefs',
      ),
    );
    if (
      laneUnits.some(unit => !unit.assigneeRef) ||
      new Set(laneUnits.map(unit => unit.assigneeRef)).size !== laneUnits.length
    )
      findings.push(
        issue(
          'fan_out_lane_owner_collision',
          'every independent fan-out lane must have a distinct bound lane owner',
          '$.executionUnits',
        ),
      );
  }
  if (kernel.kernelId === 'expert_pool') {
    if (!config.candidateCapabilities.includes(config.selectedCapability))
      findings.push(
        issue(
          'selected_capability_unknown',
          config.selectedCapability,
          '$.pattern.config.selectedCapability',
        ),
      );
    const rejected = config.rejectedCandidateReasons || [];
    const expectedRejected = config.candidateCapabilities.filter(
      capability => capability !== config.selectedCapability,
    );
    if (
      !config.selectedRouteReasonRef ||
      !sameValues(
        expectedRejected,
        rejected.map(item => item.capabilityRef),
      ) ||
      rejected.some(item => !item.reasonRef) ||
      units.filter(unit => unit.unitKind === 'route').length !== 1 ||
      units.length !== 1 ||
      units[0]?.slotId !== 'specialist'
    )
      findings.push(
        issue(
          'expert_route_evidence_mismatch',
          'expert pool requires one specialist-owned selected route and a reason for every rejected capability',
          '$.pattern.config',
        ),
      );
    findings.push(
      ...requireCanonicalTerminalCandidate(
        record,
        units[0]?.declaredOutputRefs || [],
        'expert_terminal_output_mismatch',
        'expert-pool validation and delivery must bind only the selected specialist output',
        '$.validation.candidateRefs',
      ),
    );
  }
  if (kernel.kernelId === 'generator_validator') {
    const attempts = units.filter(unit => unit.unitKind === 'attempt');
    if (!attempts.length || attempts.length !== units.length)
      findings.push(
        issue(
          'generator_attempt_missing',
          'generator-validator requires attempt units only',
          '$.executionUnits',
        ),
      );
    if (config.criteriaRef !== record.validation?.criteriaRef)
      findings.push(
        issue(
          'generator_criteria_mismatch',
          'generator-validator config and validation must bind the same criteria ref',
          '$.validation.criteriaRef',
        ),
      );
    if (attempts.length > config.maxRevisions + 1)
      findings.push(
        issue(
          'generator_revision_limit_exceeded',
          `${attempts.length} attempts exceed ${config.maxRevisions} revisions`,
          '$.executionUnits',
        ),
      );
    for (const [index, attempt] of attempts.entries()) {
      if (record.executionStrategy?.resolution !== 'selected') continue;
      if (
        attempt.attemptRevision !== index ||
        attempt.candidateDigest !== digestRefs(attempt.declaredOutputRefs) ||
        attempt.criteriaRevision !== record.validation?.criteriaRevision ||
        !attempt.fingerprintRef ||
        !attempt.validatorDecision ||
        (attempt.validatorDecision !== 'pending' && !(attempt.validatorEvidenceRefs || []).length)
      )
        findings.push(
          issue(
            'generator_attempt_evidence_mismatch',
            `attempt ${index} must bind revision, candidate, criteria, fingerprint, and validator evidence`,
            `$.executionUnits.${index}`,
          ),
        );
    }
    const acceptedAttempts = attempts.filter(item => item.validatorDecision === 'accepted');
    if (
      acceptedAttempts.length > 1 ||
      (acceptedAttempts.length === 1 && record.validation?.decision !== 'accepted') ||
      (record.validation?.decision === 'accepted' &&
        (attempts.at(-1)?.validatorDecision !== 'accepted' ||
          attempts.at(-1)?.candidateDigest !== record.validation?.candidateDigest))
    )
      findings.push(
        issue(
          'generator_validation_decision_mismatch',
          'the latest accepted attempt and top-level validation decision must identify the same candidate',
          '$.validation',
        ),
      );
    if (duplicateValues(attempts.map(item => item.fingerprintRef)).length)
      findings.push(
        issue(
          'generator_unchanged_fingerprint_repeated',
          config.unchangedFingerprintPolicy,
          '$.executionUnits',
        ),
      );
  }
  if (kernel.kernelId === 'supervisor') {
    const tasks = units.filter(unit => unit.unitKind === 'task');
    const synthesis = units.filter(unit => unit.unitKind === 'synthesis');
    if (tasks.length > config.taskCap)
      findings.push(
        issue(
          'supervisor_task_cap_exceeded',
          `${tasks.length} > ${config.taskCap}`,
          '$.executionUnits',
        ),
      );
    const distinctWorkers = new Set(tasks.map(unit => unit.assigneeRef));
    if (distinctWorkers.size > config.workerCap)
      findings.push(
        issue(
          'supervisor_worker_cap_exceeded',
          `${distinctWorkers.size} > ${config.workerCap}`,
          '$.executionUnits',
        ),
      );
    if (
      !sameOrder(
        config.discoveredTaskRefs,
        tasks.map(unit => unit.unitRef),
      ) ||
      synthesis.length !== 1 ||
      tasks.length + 1 !== units.length ||
      tasks.some(
        unit =>
          !unit.assignmentEvidenceRef ||
          unit.taskSetRef !== config.frozenTaskSetRef ||
          (record.executionStrategy?.resolution === 'selected' &&
            !unit.strategyEvidenceRefs.length),
      ) ||
      !sameOrder(
        synthesis[0]?.inputRefs,
        tasks.flatMap(unit => unit.declaredOutputRefs),
      )
    )
      findings.push(
        issue(
          'supervisor_dynamic_task_set_mismatch',
          'supervisor tasks must be dynamically assigned, frozen, and synthesized exactly once',
          '$.executionUnits',
        ),
      );
    const expected = tasks.map((unit, index) => ({
      from: unit.unitRef,
      to: synthesis[0]?.unitRef,
      payload: unit.declaredOutputRefs,
      state: 'acknowledged',
      order: index,
    }));
    const observed = handoffs.map((item, index) => ({
      from: item.fromUnitRef,
      to: item.toUnitRef,
      payload: item.payloadRefs,
      state: item.state,
      order: index,
    }));
    if (!sameOrder(expected, observed))
      findings.push(
        issue(
          'supervisor_handoff_topology_mismatch',
          'every supervisor task must have an acknowledged handoff of its exact output directly to final synthesis',
          '$.handoffs',
        ),
      );
    findings.push(
      ...requireCanonicalTerminalCandidate(
        record,
        synthesis[0]?.declaredOutputRefs || [],
        'supervisor_terminal_output_mismatch',
        'supervisor validation and delivery must bind only the final synthesis output',
        '$.validation.candidateRefs',
      ),
    );
    const supervisorRefs = record.responsibilityBindings?.assignments?.find(
      item => item.slotId === 'supervisor',
    )?.assigneeRefs;
    if (!(supervisorRefs || []).includes(config.aggregationOwnerRef))
      findings.push(
        issue(
          'supervisor_aggregation_owner_mismatch',
          config.aggregationOwnerRef,
          '$.pattern.config.aggregationOwnerRef',
        ),
      );
  }
  if (kernel.kernelId === 'hierarchical_delegation') {
    const subtrees = units.filter(unit => unit.unitKind === 'subtree');
    const byRef = new Map(subtrees.map(unit => [unit.unitRef, unit]));
    const roots = subtrees.filter(unit => unit.parentUnitRef === null);
    const childrenByParent = new Map();
    for (const unit of subtrees) {
      if (unit.parentUnitRef !== null) {
        const siblings = childrenByParent.get(unit.parentUnitRef) || [];
        siblings.push(unit);
        childrenByParent.set(unit.parentUnitRef, siblings);
      }
    }
    if (
      subtrees.length < 2 ||
      subtrees.length !== units.length ||
      roots.length !== 1 ||
      roots[0]?.depth !== 1 ||
      subtrees.some(
        unit =>
          !unit.subareaRef ||
          unit.depth > config.maxDepth ||
          (unit.parentUnitRef !== null &&
            (!byRef.has(unit.parentUnitRef) ||
              byRef.get(unit.parentUnitRef).depth + 1 !== unit.depth)),
      ) ||
      duplicateValues(subtrees.map(unit => unit.subareaRef)).length ||
      [...childrenByParent.values()].some(children => children.length > config.maxChildren) ||
      subtrees.some(unit => {
        const childOutputs = (childrenByParent.get(unit.unitRef) || []).flatMap(
          child => child.declaredOutputRefs,
        );
        return childOutputs.length && !sameOrder(unit.inputRefs, childOutputs);
      })
    )
      findings.push(
        issue(
          'hierarchy_topology_mismatch',
          'hierarchy requires one root, bounded parent/depth/branch edges, unique subareas, and child-first local synthesis',
          '$.executionUnits',
        ),
      );
    const expectedHandoffs = subtrees
      .filter(unit => unit.parentUnitRef !== null)
      .map((unit, index) => ({
        from: unit.unitRef,
        to: unit.parentUnitRef,
        payload: unit.declaredOutputRefs,
        state: 'acknowledged',
        order: index,
      }));
    const observedHandoffs = handoffs.map((item, index) => ({
      from: item.fromUnitRef,
      to: item.toUnitRef,
      payload: item.payloadRefs,
      state: item.state,
      order: index,
    }));
    if (!sameOrder(expectedHandoffs, observedHandoffs))
      findings.push(
        issue(
          'hierarchy_handoff_topology_mismatch',
          'every child subtree must have an acknowledged handoff of its exact local synthesis directly to its parent',
          '$.handoffs',
        ),
      );
    findings.push(
      ...requireCanonicalTerminalCandidate(
        record,
        roots[0]?.declaredOutputRefs || [],
        'hierarchy_terminal_output_mismatch',
        'hierarchy validation and delivery must bind only the root synthesis output',
        '$.validation.candidateRefs',
      ),
    );
  }
  return findings;
}
function semanticFindings(record, records = registries()) {
  const findings = [
    ...portableTrackedRefFindings(record),
    ...checkRegistries(records).map(item => ({ ...item, id: `registry_${item.id}` })),
  ];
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
  let selectedStrategy = null;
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
      execution.capabilityEvidence !== null ||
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
    selectedStrategy = strategy || null;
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
          execution.capabilityEvidence,
          strategy.capabilitySchemaRef,
          'strategy_capability_schema',
          '$.executionStrategy.capabilityEvidence',
        ),
      );
      if (!(execution.capabilityEvidenceRefs || []).length)
        findings.push(
          issue(
            'strategy_capability_evidence_missing',
            strategy.strategyId,
            '$.executionStrategy.capabilityEvidenceRefs',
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

  if (
    execution.resolution === 'selected' &&
    (record.executionUnits || []).some(unit => !(unit.strategyEvidenceRefs || []).length)
  )
    findings.push(
      issue(
        'unit_strategy_evidence_missing',
        'selected execution requires strategy evidence for every unit',
        '$.executionUnits',
      ),
    );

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
  if (['registered', 'third_party'].includes(record.responsibilityBindings?.sourceKind)) {
    const profile = records.responsibilities.profiles.find(
      item => item.profileId === record.responsibilityBindings.profileRef,
    );
    if (
      !profile ||
      profile.kernelId !== kernel.kernelId ||
      profile.sourceKind !== record.responsibilityBindings.sourceKind
    ) {
      findings.push(
        issue(
          'unresolved_responsibility_profile',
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
            'responsibility_profile_mismatch',
            'registered and third-party assignments must equal the resolved profile',
            '$.responsibilityBindings.assignments',
          ),
        );
      }
    }
  } else if (
    record.responsibilityBindings?.sourceKind === 'dynamic' &&
    records.responsibilities.profiles.some(
      item => item.profileId === record.responsibilityBindings.profileRef,
    )
  ) {
    findings.push(
      issue(
        'dynamic_profile_collides_with_registry',
        record.responsibilityBindings.profileRef,
        '$.responsibilityBindings.profileRef',
      ),
    );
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
  for (const unit of record.executionUnits || []) {
    const assignment = assignmentBySlot.get(unit.slotId);
    if (!assignment)
      findings.push(
        issue('unit_unbound_slot', `${unit.unitRef}:${unit.slotId}`, '$.executionUnits'),
      );
    else if (!(assignment.assigneeRefs || []).includes(unit.assigneeRef))
      findings.push(
        issue('unit_assignee_mismatch', `${unit.unitRef}:${unit.assigneeRef}`, '$.executionUnits'),
      );
  }

  if (selectedStrategy?.executionSurfaceCategory === 'orchestration_runtime') {
    const unitReceipts = execution.evidence?.unitReceipts || [];
    const receiptUnitRefs = unitReceipts.map(item => item.unitRef);
    if (!sameValues(receiptUnitRefs, unitRefs) || duplicateValues(receiptUnitRefs).length)
      findings.push(
        issue(
          'orchestration_unit_receipt_coverage_mismatch',
          'every execution unit requires exactly one correlated orchestration receipt',
          '$.executionStrategy.evidence.unitReceipts',
        ),
      );
    const correlatedRefFields = [
      'taskRef',
      'dispatchRef',
      'workerRef',
      'terminalRef',
      'taskAcknowledgementRef',
      'outputDeliveryRef',
      'workerDoneAcceptanceRef',
      'dispatchClosureRef',
      'terminalDispositionRef',
    ];
    const correlatedRefs = unitReceipts.flatMap(receipt => [
      ...correlatedRefFields.map(field => receipt[field]),
      ...(receipt.claimRefs || []),
      ...(receipt.claimDispositionRefs || []),
    ]);
    const reusedCorrelatedRefs = duplicateValues(correlatedRefs.filter(Boolean));
    if (reusedCorrelatedRefs.length)
      findings.push(
        issue(
          'orchestration_unit_receipt_reuse',
          reusedCorrelatedRefs.join(', '),
          '$.executionStrategy.evidence.unitReceipts',
        ),
      );
    for (const receipt of unitReceipts) {
      const unit = unitByRef.get(receipt.unitRef);
      if (!unit || receipt.ownerRef !== unit.assigneeRef)
        findings.push(
          issue(
            'orchestration_unit_receipt_owner_mismatch',
            `${receipt.unitRef}:${receipt.ownerRef}`,
            '$.executionStrategy.evidence.unitReceipts',
          ),
        );
      if ((receipt.claimRefs || []).length !== (receipt.claimDispositionRefs || []).length)
        findings.push(
          issue(
            'orchestration_claim_receipt_mismatch',
            receipt.unitRef,
            '$.executionStrategy.evidence.unitReceipts',
          ),
        );
    }
    if (kernel.kernelId === 'supervisor') {
      const taskUnitRefs = new Set(
        (record.executionUnits || [])
          .filter(unit => unit.unitKind === 'task')
          .map(unit => unit.unitRef),
      );
      const correlatedWorkerRefs = new Set(
        unitReceipts
          .filter(receipt => taskUnitRefs.has(receipt.unitRef))
          .map(receipt => receipt.workerRef)
          .filter(Boolean),
      );
      if (correlatedWorkerRefs.size > record.pattern.config.workerCap)
        findings.push(
          issue(
            'supervisor_worker_cap_exceeded',
            `${correlatedWorkerRefs.size} correlated orchestration workers > ${record.pattern.config.workerCap}`,
            '$.executionStrategy.evidence.unitReceipts',
          ),
        );
    }
  }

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
    } else if (entry.state === 'pending') {
      if (entry.presentEvidenceRef || entry.classificationRef)
        findings.push(
          issue('invalid_pending_output', entry.outputRef, '$.outputAccounting.entries'),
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
  const hasNonterminalUnit = (record.executionUnits || []).some(unit =>
    ['pending', 'active'].includes(unit.state),
  );
  const accountingSatisfiesPolicy = entries.every(entry => {
    const accountingState = entry.state === 'present' ? 'present' : 'classified';
    return (
      entry.state !== 'pending' &&
      kernel.outputAccounting.classificationStates.includes(entry.state) ===
        (accountingState === 'classified') &&
      kernel.outputAccounting.requiredStates.includes(accountingState)
    );
  });
  if (record.outputAccounting?.complete !== (accountingSatisfiesPolicy && !hasNonterminalUnit))
    findings.push(
      issue(
        'output_complete_flag_mismatch',
        'complete requires every entry category in kernel requiredStates and no pending or active unit',
        '$.outputAccounting.complete',
      ),
    );

  const lifecycle = record.lifecycle || {};
  const order = ['selected', 'activated', 'completed', 'accepted', 'converged'];
  let earlierSlotNotReached = false;
  for (const key of order) {
    const state = lifecycle[key]?.state;
    const positive = lifecycle[key]?.state === key;
    if (![key, 'not_reached'].includes(state))
      findings.push(
        issue(
          'lifecycle_slot_state_mismatch',
          `${key} may be only ${key} or not_reached`,
          `$.lifecycle.${key}.state`,
        ),
      );
    if (
      (positive && (earlierSlotNotReached || !(lifecycle[key]?.evidenceRefs || []).length)) ||
      (state === 'not_reached' && (lifecycle[key]?.evidenceRefs || []).length)
    )
      findings.push(issue('non_monotonic_lifecycle', key, `$.lifecycle.${key}`));
    if (!positive) earlierSlotNotReached = true;
  }
  const accountingByOutput = new Map(entries.map(entry => [entry.outputRef, entry]));
  for (const unit of record.executionUnits || []) {
    const unitEntries = (unit.declaredOutputRefs || [])
      .map(ref => accountingByOutput.get(ref))
      .filter(Boolean);
    const presentOutputs = unitEntries.filter(entry => entry.state === 'present');
    const pendingOutputs = unitEntries.filter(entry => entry.state === 'pending');
    const classifiedOutputs = unitEntries.filter(
      entry => !['present', 'pending'].includes(entry.state),
    );
    if (['pending', 'active'].includes(unit.state) && presentOutputs.length)
      findings.push(
        issue(
          'nonterminal_unit_has_present_output',
          `${unit.unitRef}: ${presentOutputs.map(entry => entry.outputRef).join(', ')}`,
          '$.executionUnits',
        ),
      );
    if (
      ['pending', 'active'].includes(unit.state) &&
      (classifiedOutputs.length ||
        pendingOutputs.length + presentOutputs.length + classifiedOutputs.length !==
          unitEntries.length)
    )
      findings.push(
        issue(
          'nonterminal_unit_has_terminal_output',
          `${unit.unitRef}: pending or active units require pending output accounting only`,
          '$.executionUnits',
        ),
      );
    if (
      unit.state === 'completed' &&
      (classifiedOutputs.length ||
        pendingOutputs.length ||
        presentOutputs.length !== unitEntries.length)
    )
      findings.push(
        issue(
          'completed_unit_has_classified_output',
          `${unit.unitRef}: completed units require present output accounting only`,
          '$.executionUnits',
        ),
      );
    if (
      unit.state === 'classified' &&
      (presentOutputs.length ||
        pendingOutputs.length ||
        classifiedOutputs.length !== unitEntries.length)
    )
      findings.push(
        issue(
          'classified_unit_has_present_output',
          `${unit.unitRef}: classified units require non-present terminal classifications only`,
          '$.executionUnits',
        ),
      );
  }
  if (
    lifecycle.completed?.state === 'completed' &&
    (record.executionUnits || []).some(unit => ['pending', 'active'].includes(unit.state))
  )
    findings.push(
      issue(
        'completed_lifecycle_has_nonterminal_unit',
        'completed lifecycle cannot contain pending or active execution units',
        '$.lifecycle.completed',
      ),
    );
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
      .filter(unit => unit.unitKind === 'synthesis' && !['pending', 'active'].includes(unit.state))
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
      .filter(unit => unit.unitKind === 'subtree' && !['pending', 'active'].includes(unit.state))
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
  const independentOwners = [
    ...new Set(
      assignments
        .filter(item => item.slotId !== 'validator')
        .flatMap(item => item.assigneeRefs || []),
    ),
  ];
  if (
    execution.resolution === 'selected' &&
    (!independentOwners.every(ref => record.validation?.independentFromRefs?.includes(ref)) ||
      record.validation?.independentFromRefs?.includes(record.validation?.validatorRef))
  )
    findings.push(
      issue(
        'validation_independence_mismatch',
        'validation independence must cover every non-validator owner and exclude the validator',
        '$.validation.independentFromRefs',
      ),
    );
  const decisionEvidence = record.validation?.decisionEvidence || [];
  const decisionEvidenceRefs = decisionEvidence.map(item => item.evidenceRef);
  for (const duplicate of duplicateValues(decisionEvidenceRefs))
    findings.push(
      issue('duplicate_validation_evidence', duplicate, '$.validation.decisionEvidence'),
    );
  for (const evidence of decisionEvidence)
    if (
      evidence.validatorRef !== record.validation?.validatorRef ||
      evidence.candidateDigest !== record.validation?.candidateDigest ||
      evidence.criteriaRevision !== record.validation?.criteriaRevision
    )
      findings.push(
        issue(
          'validation_evidence_identity_mismatch',
          evidence.evidenceRef,
          '$.validation.decisionEvidence',
        ),
      );
  const candidateOwnedIdentityEntries = semanticIdentityEntries(record);
  const candidateOwnedIdentities = new Set(candidateOwnedIdentityEntries.map(entry => entry.value));
  const reusedValidationRefs = [
    ...decisionEvidenceRefs,
    ...(lifecycle.accepted?.evidenceRefs || []),
  ].filter(ref => candidateOwnedIdentities.has(ref));
  if (reusedValidationRefs.length)
    findings.push(
      issue(
        'validation_runtime_receipt_reuse',
        [...new Set(reusedValidationRefs)].join(', '),
        '$.validation.decisionEvidence',
      ),
    );
  if (
    execution.resolution === 'selected' &&
    (!record.validation?.criteriaRef ||
      !record.validation?.criteriaRevision ||
      record.validation?.candidateDigest !== digestRefs(record.validation?.candidateRefs))
  )
    findings.push(
      issue(
        'validation_identity_mismatch',
        'selected validation must bind exact candidate refs, digest, criteria, and criteria revision',
        '$.validation',
      ),
    );
  if (
    record.validation?.decision === 'accepted' &&
    (!decisionEvidence.length || lifecycle.accepted?.state !== 'accepted')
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
  if (
    lifecycle.accepted?.state === 'accepted' &&
    !(lifecycle.accepted.evidenceRefs || []).every(ref => decisionEvidenceRefs.includes(ref))
  )
    findings.push(
      issue(
        'lifecycle_acceptance_evidence_mismatch',
        'accepted lifecycle evidence must resolve to typed validation evidence',
        '$.lifecycle.accepted.evidenceRefs',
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
    if (!sameOrder(chainIds, record.deliveryResolution.resolvedParentChain))
      findings.push(
        issue(
          'delivery_parent_chain_mismatch',
          chainIds.join(' -> '),
          '$.deliveryResolution.resolvedParentChain',
        ),
      );
    const incompatibleSurfaceAdapter = chain.find(
      item =>
        item.executionSurfaceCategory !== 'any' &&
        item.executionSurfaceCategory !== execution.executionSurfaceCategory,
    );
    if (execution.resolution === 'selected' && incompatibleSurfaceAdapter)
      findings.push(
        issue(
          'delivery_adapter_surface_mismatch',
          `${incompatibleSurfaceAdapter.adapterId}:${incompatibleSurfaceAdapter.executionSurfaceCategory} != ${execution.executionSurfaceCategory}`,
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
  if (
    !sameValues(record.deliveryResolution?.candidateRefs, record.validation?.candidateRefs) ||
    record.deliveryResolution?.candidateDigest !== record.validation?.candidateDigest
  )
    findings.push(
      issue(
        'delivery_candidate_identity_mismatch',
        'delivery must preserve validated candidate refs and digest',
        '$.deliveryResolution.candidateRefs',
      ),
    );
  if (record.deliveryResolution?.disposition === 'delivered') {
    const validationIdentityIsExact =
      record.validation?.decision === 'accepted' &&
      Boolean(record.validation.criteriaRef) &&
      Boolean(record.validation.criteriaRevision) &&
      record.validation.candidateDigest === digestRefs(record.validation.candidateRefs) &&
      decisionEvidence.length > 0 &&
      decisionEvidence.every(
        evidence =>
          evidence.validatorRef === record.validation.validatorRef &&
          evidence.candidateDigest === record.validation.candidateDigest &&
          evidence.criteriaRevision === record.validation.criteriaRevision,
      );
    const validationIsIndependent =
      (!validatorAssignment.length ||
        validatorAssignment.includes(record.validation?.validatorRef)) &&
      independentOwners.every(ref => record.validation?.independentFromRefs?.includes(ref)) &&
      !record.validation?.independentFromRefs?.includes(record.validation?.validatorRef) &&
      reusedValidationRefs.length === 0;
    const acceptedEvidenceIsExact =
      lifecycle.accepted?.state === 'accepted' &&
      (lifecycle.accepted.evidenceRefs || []).length > 0 &&
      lifecycle.accepted.evidenceRefs.every(ref => decisionEvidenceRefs.includes(ref));
    if (
      !validationIdentityIsExact ||
      !validationIsIndependent ||
      !acceptedEvidenceIsExact ||
      lifecycle.converged?.state !== 'converged'
    )
      findings.push(
        issue(
          'delivery_before_accepted_validation',
          'delivered requires exact independent accepted validation plus accepted and converged lifecycle evidence',
          '$.deliveryResolution.disposition',
        ),
      );
  }
  const universe = record.declaredResourceUniverse || {};
  const declaredResources = universe.resources || [];
  const declaredResourceRefs = declaredResources.map(item => item.resourceRef);
  if (
    !universe.bindingRef ||
    universe.bindingRef === record.recordRef ||
    universe.bindingRef === universe.universeRef ||
    universe.universeDigest !== digestRefs(declaredResources)
  )
    findings.push(
      issue(
        'resource_universe_binding_mismatch',
        'declared resource universe requires a distinct external binding and exact digest',
        '$.declaredResourceUniverse',
      ),
    );
  for (const duplicate of duplicateValues(declaredResourceRefs))
    findings.push(
      issue('duplicate_declared_resource', duplicate, '$.declaredResourceUniverse.resources'),
    );
  const resources = record.settlement?.resources || [];
  const resourceRefs = resources.map(item => item.resourceRef);
  if (
    record.settlement?.resourceUniverseRef !== universe.universeRef ||
    record.settlement?.resourceUniverseDigest !== universe.universeDigest ||
    !sameValues(declaredResourceRefs, resourceRefs)
  )
    findings.push(
      issue(
        'settlement_resource_coverage_mismatch',
        'externally bound declared resources and settlement rows must be bijective',
        '$.settlement',
      ),
    );
  for (const duplicate of duplicateValues(resourceRefs))
    findings.push(issue('duplicate_settlement_resource', duplicate, '$.settlement.resources'));
  const allAssignees = new Set(assignments.flatMap(item => item.assigneeRefs || []));
  const declaredByRef = new Map(declaredResources.map(item => [item.resourceRef, item]));
  for (const resource of resources) {
    const declared = declaredByRef.get(resource.resourceRef);
    if (
      !declared ||
      declared.kind !== resource.kind ||
      declared.ownerRef !== resource.ownerRef ||
      declared.expectedDisposition !== resource.disposition
    )
      findings.push(
        issue(
          'settlement_resource_identity_mismatch',
          resource.resourceRef,
          '$.settlement.resources',
        ),
      );
    if (execution.resolution === 'selected' && !allAssignees.has(resource.ownerRef))
      findings.push(
        issue(
          'settlement_owner_unbound',
          `${resource.resourceRef}:${resource.ownerRef}`,
          '$.settlement.resources',
        ),
      );
  }
  if (selectedStrategy?.executionSurfaceCategory === 'orchestration_runtime') {
    const unitReceipts = execution.evidence?.unitReceipts || [];
    const expectedRuntimeResources = new Map();
    for (const receipt of unitReceipts) {
      for (const [kind, ref] of [
        ['task', receipt.taskRef],
        ['dispatch', receipt.dispatchRef],
        ['worker', receipt.workerRef],
        ['terminal', receipt.terminalRef],
        ...(receipt.claimRefs || []).map(ref => ['claim', ref]),
      ])
        expectedRuntimeResources.set(ref, { kind, ownerRef: receipt.ownerRef });
    }
    const runtimeKinds = new Set(['task', 'dispatch', 'worker', 'terminal', 'claim']);
    const declaredRuntimeResources = declaredResources.filter(item => runtimeKinds.has(item.kind));
    if (
      declaredRuntimeResources.length !== expectedRuntimeResources.size ||
      declaredRuntimeResources.some(item => {
        const expected = expectedRuntimeResources.get(item.resourceRef);
        return !expected || expected.kind !== item.kind || expected.ownerRef !== item.ownerRef;
      })
    )
      findings.push(
        issue(
          'orchestration_resource_universe_mismatch',
          'Task, Dispatch, worker, terminal, and claim resources must correlate per execution unit',
          '$.declaredResourceUniverse.resources',
        ),
      );
    for (const kind of runtimeKinds)
      if (!declaredRuntimeResources.some(item => item.kind === kind))
        findings.push(
          issue(
            'orchestration_resource_kind_missing',
            kind,
            '$.declaredResourceUniverse.resources',
          ),
        );
  }
  const expectedOverall = resources.some(item => item.disposition === 'unknown')
    ? 'unknown'
    : resources.some(item => item.disposition === 'retained')
      ? 'retained'
      : 'settled';
  if (record.settlement?.overall !== expectedOverall)
    findings.push(
      issue(
        'settlement_overall_mismatch',
        `overall must be ${expectedOverall}`,
        '$.settlement.overall',
      ),
    );
  if (
    lifecycle.converged?.state === 'converged' &&
    (record.settlement?.overall !== 'settled' ||
      resources.some(item => item.disposition !== 'settled') ||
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
  const selectedLifecycleProven =
    record.lifecycle?.selected?.state === 'selected' &&
    (record.lifecycle.selected.evidenceRefs || []).length > 0;
  return {
    kind: 'workflow-pattern-execution-check-report/v2',
    status: 'report_only',
    authorityEffect: 'none',
    file,
    readable: true,
    executable:
      findings.length === 0 &&
      record.executionStrategy?.resolution === 'selected' &&
      selectedLifecycleProven,
    acceptedAsEvidence:
      findings.length === 0 &&
      record.executionStrategy?.resolution === 'selected' &&
      selectedLifecycleProven,
    kernelId: record.pattern?.kernelId || null,
    strategyId: record.executionStrategy?.strategyId || null,
    findings,
  };
}
module.exports = { checkRecordV2, digestRefs, reportForV2, resolveAdapterChain };

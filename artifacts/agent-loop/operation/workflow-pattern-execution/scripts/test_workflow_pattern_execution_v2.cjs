#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  checkRecord,
  computedDigest: computedV1Digest,
  reportFor,
} = require('./check_workflow_pattern_execution_record.cjs');
const { buildExamples } = require('./build_v2_examples.cjs');
const { checkRecordV2, digestRefs } = require('./check_workflow_pattern_execution_record_v2.cjs');
const { executionPlan } = require('./execute_workflow_pattern_v2.cjs');
const { migrateV1ToV2 } = require('./migrate_workflow_pattern_execution_v1_to_v2.cjs');
const {
  registries,
} = require('../../../../loop-architecture/package/workflow-pattern-registry-contract/scripts/check_workflow_pattern_registries.cjs');

const ROOT = path.resolve(__dirname, '../../../../..');
function examples() {
  return buildExamples();
}
function clone(value) {
  return structuredClone(value);
}
function ids(value) {
  return checkRecord(value).map(item => item.id);
}
function refreshResourceUniverse(record) {
  const digest = digestRefs(record.declaredResourceUniverse.resources);
  record.declaredResourceUniverse.universeDigest = digest;
  record.settlement.resourceUniverseDigest = digest;
}
function rebindUnitResources(record, unitRef, ownerRef) {
  for (const resource of record.declaredResourceUniverse.resources)
    if (resource.resourceRef.endsWith(unitRef)) resource.ownerRef = ownerRef;
  for (const resource of record.settlement.resources)
    if (resource.resourceRef.endsWith(unitRef)) resource.ownerRef = ownerRef;
  refreshResourceUniverse(record);
}
function acceptAndConverge(record, candidateRefs, evidenceRef = 'evidence:validation:accepted') {
  const digest = digestRefs(candidateRefs);
  record.validation.candidateRefs = candidateRefs;
  record.validation.candidateDigest = digest;
  record.validation.decision = 'accepted';
  record.validation.decisionEvidence = [
    {
      evidenceRef,
      evidenceType: 'validator_decision',
      validatorRef: record.validation.validatorRef,
      candidateDigest: digest,
      criteriaRevision: record.validation.criteriaRevision,
    },
  ];
  record.lifecycle.accepted = { state: 'accepted', evidenceRefs: [evidenceRef] };
  record.lifecycle.converged = { state: 'converged', evidenceRefs: ['evidence:converged'] };
  if (record.pattern.kernelId === 'generator_validator') {
    const acceptedAttempt = record.executionUnits.at(-1);
    acceptedAttempt.validatorDecision = 'accepted';
    acceptedAttempt.validatorEvidenceRefs = [evidenceRef];
  }
  record.deliveryResolution.candidateRefs = candidateRefs;
  record.deliveryResolution.candidateDigest = digest;
  record.deliveryResolution.disposition = 'delivered';
}
function canonicalV2Examples() {
  const values = examples();
  return registries().kernels.kernels.map(kernel => [kernel, values[kernel.canonicalV2ExampleRef]]);
}
function resetAfterActivation(record) {
  for (const key of ['completed', 'accepted', 'converged'])
    record.lifecycle[key] = { state: 'not_reached', evidenceRefs: [] };
  record.validation.decision = 'pending';
  record.validation.decisionEvidence = [];
  record.deliveryResolution.disposition = 'pending';
}
function terminalCandidateUnit(record) {
  return record.executionUnits.find(unit =>
    record.validation.candidateRefs.every(ref => unit.declaredOutputRefs.includes(ref)),
  );
}

test('version dispatch keeps a v1 fixture readable', () => {
  const file = path.join(
    ROOT,
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples/pipeline.example.json',
  );
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(reportFor(file, record).acceptedAsEvidence, true);
});

test('all six canonical v2 kernel examples validate', () => {
  const canonicalRefs = new Set(
    registries().kernels.kernels.map(kernel => kernel.canonicalV2ExampleRef),
  );
  const canonical = Object.entries(examples()).filter(([ref]) => canonicalRefs.has(ref));
  assert.equal(canonical.length, 6);
  for (const [ref, record] of canonical) assert.deepEqual(checkRecord(record), [], ref);
});

test('an unselected record is neither executable nor accepted as evidence', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  for (const key of ['selected', 'activated', 'completed', 'accepted', 'converged'])
    record.lifecycle[key] = { state: 'not_reached', evidenceRefs: [] };
  const report = reportFor('<memory>', record);
  assert.deepEqual(report.findings, []);
  assert.equal(report.executable, false);
  assert.equal(report.acceptedAsEvidence, false);
  assert.equal(executionPlan(record).executable, false);
});

test('terminal validation and delivery candidates must be declared by each canonical output unit', () => {
  const adversaries = [
    ['fan-out-fan-in.example.json', 'fan_out_terminal_output_mismatch'],
    ['expert-pool.example.json', 'expert_terminal_output_mismatch'],
    ['supervisor.example.json', 'supervisor_terminal_output_mismatch'],
    ['hierarchical-delegation.example.json', 'hierarchy_terminal_output_mismatch'],
  ];
  for (const [name, expected] of adversaries) {
    const record = clone(
      examples()[`artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/${name}`],
    );
    acceptAndConverge(record, ['output:not-declared']);
    assert.ok(ids(record).includes(expected), `${name}: ${JSON.stringify(ids(record))}`);
  }
});

test('topology-required handoffs must be acknowledged before acceptance or convergence', () => {
  const adversaries = [
    ['pipeline.example.json', 'pipeline_handoff_topology_mismatch'],
    ['fan-out-fan-in.example.json', 'fan_out_handoff_topology_mismatch'],
    ['supervisor.example.json', 'supervisor_handoff_topology_mismatch'],
    ['hierarchical-delegation.example.json', 'hierarchy_handoff_topology_mismatch'],
  ];
  for (const [name, expected] of adversaries) {
    const record = clone(
      examples()[`artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/${name}`],
    );
    acceptAndConverge(record, record.validation.candidateRefs);
    for (const handoff of record.handoffs) handoff.state = 'blocked';
    assert.ok(ids(record).includes(expected), `${name}: ${JSON.stringify(ids(record))}`);
  }
});

test('selection and capability evidence cannot be reused as acceptance evidence', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ];
  for (const evidenceRef of [
    source.lifecycle.selected.evidenceRefs[0],
    source.executionStrategy.capabilityEvidenceRefs[0],
  ]) {
    const record = clone(source);
    acceptAndConverge(record, record.validation.candidateRefs, evidenceRef);
    assert.ok(
      ids(record).includes('validation_runtime_receipt_reuse'),
      `${evidenceRef}: ${JSON.stringify(ids(record))}`,
    );
  }
});

test('known input, runtime, output, handoff, and candidate refs cannot self-attest validation', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  const semanticallyKnownRefs = [
    source.recordRef,
    source.responsibilityBindings.profileRef,
    source.executionUnits[0].unitRef,
    source.executionUnits[0].assigneeRef,
    source.executionUnits[0].inputRefs[0],
    source.executionUnits[0].declaredOutputRefs[0],
    source.handoffs[0].handoffRef,
    source.handoffs[0].fromUnitRef,
    source.handoffs[0].payloadRefs[0],
    source.outputAccounting.entries[0].outputRef,
    source.outputAccounting.entries[0].presentEvidenceRef,
    source.validation.candidateRefs[0],
    source.deliveryResolution.candidateRefs[0],
  ];
  assert.ok(semanticallyKnownRefs.includes('handoff:1'));
  for (const evidenceRef of new Set(semanticallyKnownRefs)) {
    const record = clone(source);
    acceptAndConverge(record, record.validation.candidateRefs, evidenceRef);
    assert.ok(
      ids(record).includes('validation_runtime_receipt_reuse'),
      `${evidenceRef}: ${JSON.stringify(ids(record))}`,
    );
  }
  const externalEvidence = clone(source);
  acceptAndConverge(
    externalEvidence,
    externalEvidence.validation.candidateRefs,
    'evidence:independent-validator:external',
  );
  assert.deepEqual(checkRecord(externalEvidence), []);
});

test('every typed candidate-owned semantic identity class is ineligible as validation evidence', () => {
  const pipeline =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  const supervisor =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ];
  const receipt = supervisor.executionStrategy.evidence.unitReceipts[0];
  const identityCases = [
    ['pattern registry id', pipeline.pattern.registryRef],
    ['strategy registry id', pipeline.executionStrategy.registryRef],
    ['delivery registry id', pipeline.deliveryResolution.registryRef],
    ['semantic validator id', pipeline.pattern.semanticValidatorId],
    ['policy id', pipeline.outputAccounting.policyId],
    ['strategy id', pipeline.executionStrategy.strategyId],
    ['delivery id', pipeline.deliveryResolution.adapterId],
    ['profile id', pipeline.responsibilityBindings.profileRef],
    ['kernel id', pipeline.pattern.kernelId],
    ['slot id', pipeline.responsibilityBindings.assignments[0].slotId],
    ['parent-chain id', pipeline.deliveryResolution.resolvedParentChain[0]],
    ['generic ref', pipeline.objective.objectiveRef],
    ['resource identity', pipeline.declaredResourceUniverse.resources[0].resourceRef],
    ['input identity', pipeline.executionUnits[0].inputRefs[0]],
    ['output identity', pipeline.executionUnits[0].declaredOutputRefs[0]],
    ['handoff identity', pipeline.handoffs[0].handoffRef],
    ['candidate ref', pipeline.validation.candidateRefs[0]],
    ['candidate digest', pipeline.validation.candidateDigest],
    ['lifecycle identity', pipeline.lifecycle.completed.evidenceRefs[0]],
    ['runtime Task identity', receipt.taskRef],
    ['runtime Dispatch identity', receipt.dispatchRef],
    ['runtime worker identity', receipt.workerRef],
    ['runtime terminal identity', receipt.terminalRef],
    ['runtime claim identity', receipt.claimRefs[0]],
    ['runtime receipt identity', receipt.workerDoneAcceptanceRef],
  ];
  for (const [identityClass, evidenceRef] of identityCases) {
    const source = identityClass.startsWith('runtime ') ? supervisor : pipeline;
    const record = clone(source);
    acceptAndConverge(record, record.validation.candidateRefs, evidenceRef);
    assert.ok(
      ids(record).includes('validation_runtime_receipt_reuse'),
      `${identityClass}: ${evidenceRef}: ${JSON.stringify(ids(record))}`,
    );
  }

  const externalEvidence = clone(pipeline);
  acceptAndConverge(
    externalEvidence,
    externalEvidence.validation.candidateRefs,
    'evidence:typed-independent-validation:external',
  );
  assert.deepEqual(checkRecord(externalEvidence), []);
});

test('every orchestration unit receipt identity is ineligible as validator evidence', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ];
  const receipt = source.executionStrategy.evidence.unitReceipts[0];
  const runtimeRefs = Object.entries(receipt).flatMap(([key, value]) =>
    /Refs?$/.test(key) ? (Array.isArray(value) ? value : [value]) : [],
  );
  assert.ok(runtimeRefs.includes(receipt.workerRef));
  for (const runtimeRef of runtimeRefs) {
    const record = clone(source);
    acceptAndConverge(record, record.validation.candidateRefs, runtimeRef);
    assert.ok(
      ids(record).includes('validation_runtime_receipt_reuse'),
      `${runtimeRef}: ${JSON.stringify(ids(record))}`,
    );
  }
});

test('supervisor workerCap counts distinct correlated orchestration worker resources', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  const tasks = record.executionUnits.filter(unit => unit.unitKind === 'task');
  record.pattern.config.workerCap = 1;
  tasks[1].assigneeRef = tasks[0].assigneeRef;
  record.executionStrategy.evidence.unitReceipts.find(
    receipt => receipt.unitRef === tasks[1].unitRef,
  ).ownerRef = tasks[0].assigneeRef;
  rebindUnitResources(record, tasks[1].unitRef, tasks[0].assigneeRef);
  assert.ok(ids(record).includes('supervisor_worker_cap_exceeded'));
});

test('deterministic local pipeline needs no prompt or worker receipts', () => {
  const record =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  assert.equal(record.executionStrategy.strategyId, 'strategy.local.coordinator/v1');
  assert.equal('promptQuality' in record, false);
  assert.equal(JSON.stringify(record).includes('workerDone'), false);
  assert.deepEqual(checkRecord(record), []);
});

test('blocked output is classified without fabricated present evidence', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/generator-validator.example.json'
    ],
  );
  const entry = record.outputAccounting.entries[0];
  entry.state = 'blocked';
  delete entry.presentEvidenceRef;
  entry.classificationRef = `classification:${entry.outputRef}:blocked`;
  record.executionUnits[0].state = 'classified';
  assert.deepEqual(checkRecord(record), []);
});

test('fan-out lane classification remains valid while synthesis stays present', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  const lane = record.executionUnits.find(unit => unit.unitKind === 'lane');
  const entry = record.outputAccounting.entries.find(
    item => item.outputRef === lane.declaredOutputRefs[0],
  );
  entry.state = 'blocked';
  delete entry.presentEvidenceRef;
  entry.classificationRef = `classification:${entry.outputRef}:blocked`;
  lane.state = 'classified';
  assert.deepEqual(checkRecord(record), []);
});

test('supervisor mixed classified Task and present synthesis output remains valid', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  const task = record.executionUnits.find(unit => unit.unitKind === 'task');
  const entry = record.outputAccounting.entries.find(
    item => item.outputRef === task.declaredOutputRefs[0],
  );
  entry.state = 'cancelled';
  delete entry.presentEvidenceRef;
  entry.classificationRef = `classification:${entry.outputRef}:cancelled`;
  task.state = 'classified';
  assert.deepEqual(checkRecord(record), []);
});

test('all six kernel policies enforce the exact unit-output state join', () => {
  for (const [kernel, source] of canonicalV2Examples()) {
    for (const unitState of ['pending', 'active']) {
      const record = clone(source);
      resetAfterActivation(record);
      const unit = terminalCandidateUnit(record);
      unit.state = unitState;
      for (const outputRef of unit.declaredOutputRefs) {
        const entry = record.outputAccounting.entries.find(item => item.outputRef === outputRef);
        entry.state = 'pending';
        delete entry.presentEvidenceRef;
        delete entry.classificationRef;
      }
      record.outputAccounting.complete = false;
      assert.deepEqual(checkRecord(record), [], `${kernel.kernelId}:${unitState}:pending`);

      const classified = clone(record);
      const classifiedUnit = terminalCandidateUnit(classified);
      for (const outputRef of classifiedUnit.declaredOutputRefs) {
        const entry = classified.outputAccounting.entries.find(
          item => item.outputRef === outputRef,
        );
        entry.state = kernel.outputAccounting.classificationStates[0];
        entry.classificationRef = `classification:${entry.outputRef}:${entry.state}`;
      }
      classified.outputAccounting.complete = true;
      const classifiedFindingIds = ids(classified);
      assert.ok(
        classifiedFindingIds.includes('nonterminal_unit_has_terminal_output'),
        `${kernel.kernelId}:${unitState}: ${JSON.stringify(classifiedFindingIds)}`,
      );
      assert.ok(
        classifiedFindingIds.includes('output_complete_flag_mismatch'),
        `${kernel.kernelId}:${unitState}: ${JSON.stringify(classifiedFindingIds)}`,
      );
    }

    const completed = clone(source);
    resetAfterActivation(completed);
    const completedUnit = terminalCandidateUnit(completed);
    for (const outputRef of completedUnit.declaredOutputRefs) {
      const entry = completed.outputAccounting.entries.find(item => item.outputRef === outputRef);
      entry.state = kernel.outputAccounting.classificationStates[0];
      delete entry.presentEvidenceRef;
      entry.classificationRef = `classification:${entry.outputRef}:${entry.state}`;
    }
    assert.ok(
      ids(completed).includes('completed_unit_has_classified_output'),
      `${kernel.kernelId}:completed`,
    );

    const classified = clone(source);
    resetAfterActivation(classified);
    terminalCandidateUnit(classified).state = 'classified';
    assert.ok(
      ids(classified).includes('classified_unit_has_present_output'),
      `${kernel.kernelId}:classified`,
    );
  }
});

test('execution-unit state agrees with output accounting and completed lifecycle', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  for (const state of ['pending', 'active']) {
    const record = clone(source);
    record.executionUnits[0].state = state;
    const findingIds = ids(record);
    assert.ok(findingIds.includes('nonterminal_unit_has_present_output'), state);
    assert.ok(findingIds.includes('completed_lifecycle_has_nonterminal_unit'), state);
  }

  const classifiedWithPresentOutput = clone(source);
  classifiedWithPresentOutput.executionUnits[0].state = 'classified';
  assert.ok(ids(classifiedWithPresentOutput).includes('classified_unit_has_present_output'));

  const completedWithClassification = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/generator-validator.example.json'
    ],
  );
  const entry = completedWithClassification.outputAccounting.entries[0];
  entry.state = 'blocked';
  delete entry.presentEvidenceRef;
  entry.classificationRef = `classification:${entry.outputRef}:blocked`;
  assert.ok(ids(completedWithClassification).includes('completed_unit_has_classified_output'));
});

test('fan-out synthesis cannot be replaced by a classification', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  const synthesis = record.executionUnits.find(unit => unit.unitKind === 'synthesis');
  const entry = record.outputAccounting.entries.find(
    item => item.outputRef === synthesis.declaredOutputRefs[0],
  );
  entry.state = 'blocked';
  delete entry.presentEvidenceRef;
  entry.classificationRef = `classification:${entry.outputRef}:blocked`;
  synthesis.state = 'classified';
  assert.ok(ids(record).includes('synthesis_output_must_be_present'));
});

test('handoffs must bind existing units and source-declared payloads', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.handoffs[0].payloadRefs = ['output:not-produced-by-source'];
  assert.ok(ids(record).includes('handoff_payload_mismatch'));
});

test('fabricated present output beside a classification is rejected', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/generator-validator.example.json'
    ],
  );
  const entry = record.outputAccounting.entries[0];
  entry.state = 'blocked';
  entry.classificationRef = `classification:${entry.outputRef}:blocked`;
  assert.ok(ids(record).includes('fabricated_or_invalid_classification'));
});

test('provider evidence must validate through the selected strategy', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  delete record.executionStrategy.evidence.unitReceipts;
  assert.ok(ids(record).includes('strategy_evidence_schema'));
});

test('provider identity cannot be supplied as a pattern', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.pattern.kernelId = 'orca_orchestration';
  assert.ok(ids(record).includes('provider_as_pattern'));
});

test('moderated debate resolves through its generator-validator parent without framework edits', () => {
  const record =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ];
  const plan = executionPlan(record);
  assert.equal(plan.executable, true);
  assert.deepEqual(plan.adapterChain, [
    'delivery.context.moderated_debate.v1',
    'delivery.generator_validator.v2',
  ]);
});

test('delivery adapter lineage is the exact ordered acyclic child-to-root chain', () => {
  const values = registries();
  const moderated = values.delivery.adapters.find(
    adapter => adapter.adapterId === 'delivery.context.moderated_debate.v1',
  );
  const child = {
    ...clone(moderated),
    adapterId: 'delivery.context.child-debate.v1',
    parentAdapterId: moderated.adapterId,
  };
  values.delivery.adapters.push(child);
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ],
  );
  record.deliveryResolution.adapterId = child.adapterId;
  record.deliveryResolution.resolvedParentChain = [
    child.adapterId,
    moderated.adapterId,
    moderated.parentAdapterId,
  ];
  assert.deepEqual(checkRecordV2(record, values), []);

  record.deliveryResolution.resolvedParentChain = [
    child.adapterId,
    moderated.parentAdapterId,
    moderated.adapterId,
  ];
  assert.ok(
    checkRecordV2(record, values).some(item => item.id === 'delivery_parent_chain_mismatch'),
  );
});

test('delivery adapter surface mismatch is rejected', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ],
  );
  record.executionStrategy.executionSurfaceCategory = 'delegated_subagent';
  record.deliveryResolution.executionSurfaceCategory = 'delegated_subagent';
  assert.ok(ids(record).includes('strategy_descriptor_mismatch'));
  assert.ok(ids(record).includes('delivery_adapter_surface_mismatch'));
});

test('delivery adapter descendants inherit every restricted ancestor surface', () => {
  const values = registries();
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ],
  );
  const moderated = values.delivery.adapters.find(
    adapter => adapter.adapterId === 'delivery.context.moderated_debate.v1',
  );
  const child = {
    ...clone(moderated),
    adapterId: 'delivery.context.moderated_debate_child.v1',
    parentAdapterId: moderated.adapterId,
    executionSurfaceCategory: 'any',
  };
  values.delivery.adapters.push(child);
  record.deliveryResolution.adapterId = child.adapterId;
  record.deliveryResolution.resolvedParentChain = [
    child.adapterId,
    moderated.adapterId,
    moderated.parentAdapterId,
  ];
  record.executionStrategy = {
    ...record.executionStrategy,
    strategyId: 'strategy.local.coordinator/v1',
    executionSurfaceCategory: 'local_coordinator',
    capabilitySchemaRef:
      'artifacts/loop-architecture/package/workflow-pattern-registry-contract/schemas/strategy-capabilities.schema.json#/$defs/local_coordinator',
    evidenceSchemaRef:
      'artifacts/loop-architecture/package/workflow-pattern-registry-contract/schemas/execution-strategy-evidence.schema.json#/$defs/local_coordinator',
    evidence: { coordinatorRef: 'coordinator:moderated-debate' },
  };
  record.deliveryResolution.executionSurfaceCategory = 'local_coordinator';
  assert.ok(
    checkRecordV2(record, values).some(item => item.id === 'delivery_adapter_surface_mismatch'),
  );
  assert.equal(executionPlan(record, values).executable, false);
});

test('kernel requiredStates decide whether classified accounting can be complete', () => {
  for (const [kernel, source] of canonicalV2Examples()) {
    const record = clone(source);
    resetAfterActivation(record);
    const unit = terminalCandidateUnit(record);
    unit.state = 'classified';
    for (const outputRef of unit.declaredOutputRefs) {
      const entry = record.outputAccounting.entries.find(item => item.outputRef === outputRef);
      entry.state = kernel.outputAccounting.classificationStates[0];
      delete entry.presentEvidenceRef;
      entry.classificationRef = `classification:${entry.outputRef}:${entry.state}`;
    }
    record.outputAccounting.complete = true;
    const findingIds = ids(record);
    if (kernel.outputAccounting.requiredStates.includes('classified'))
      assert.equal(findingIds.includes('output_complete_flag_mismatch'), false, kernel.kernelId);
    else {
      assert.ok(findingIds.includes('output_complete_flag_mismatch'), kernel.kernelId);
      assert.equal(executionPlan(record).executable, false, kernel.kernelId);
    }
  }
});

test('v1 migration is deterministic, source-bound, and requires strategy context', () => {
  const sourceRef =
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples/pipeline.example.json';
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, sourceRef), 'utf8'));
  const first = migrateV1ToV2(source, sourceRef);
  const second = migrateV1ToV2(source, sourceRef);
  assert.deepEqual(first, second);
  assert.match(first.migration.sourceRecordDigest, /^sha256:[0-9a-f]{64}$/);
  assert.equal(first.executionStrategy.resolution, 'require_context');
  assert.equal(reportFor('<migration>', first).executable, false);
  assert.deepEqual(checkRecord(first), []);
});

test('v1 migration preserves a valid deferred non-present fan-out lane', () => {
  const sourceRef =
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples/fan-out-fan-in.example.json';
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, sourceRef), 'utf8'));
  const deferredLane = source.pattern.lanes.find(item => item.laneRef === 'lane:lifecycle');
  source.completionEvidence.presentOutputRefs = source.completionEvidence.presentOutputRefs.filter(
    ref => ref !== deferredLane.outputRef,
  );
  source.integrity.digest = computedV1Digest(source);
  assert.deepEqual(checkRecord(source), []);

  const migrated = migrateV1ToV2(source, sourceRef);
  const entry = migrated.outputAccounting.entries.find(
    item => item.outputRef === deferredLane.outputRef,
  );
  assert.deepEqual(entry, {
    outputRef: deferredLane.outputRef,
    state: 'deferred',
    classificationRef: `classification:${deferredLane.outputRef}:deferred`,
  });
  assert.equal(migrated.outputAccounting.complete, true);
  assert.equal(
    migrated.executionUnits.find(unit => unit.declaredOutputRefs.includes(deferredLane.outputRef))
      .state,
    'classified',
  );
  assert.equal(JSON.stringify(migrated).includes('/-1'), false);
  assert.deepEqual(checkRecord(migrated), []);
});

test('migration and v2 checking reject non-portable source record refs', () => {
  const sourceRef =
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples/pipeline.example.json';
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, sourceRef), 'utf8'));
  for (const nonPortableRef of [
    '/Users/example/private/pipeline.example.json',
    '~/private/pipeline.example.json',
    '~alice/private/pipeline.example.json',
    '~alice',
    'C:private\\pipeline.example.json',
    'C:private/pipeline.example.json',
    'C:\\private\\pipeline.example.json',
    'C:/private/pipeline.example.json',
    '\\\\server\\private\\pipeline.example.json',
    'file:private/pipeline.example.json',
    'local:private/pipeline.example.json',
    'private\\pipeline.example.json',
    '../peer-worktree/pipeline.example.json',
  ])
    assert.throws(
      () => migrateV1ToV2(source, nonPortableRef),
      /sourceRecordRef must be a portable tracked ref/,
    );

  for (const nonPortableRef of [
    '/Users/example/private/pipeline.example.json',
    '~alice/private/pipeline.example.json',
    'C:private/pipeline.example.json',
    '\\\\server\\private\\pipeline.example.json',
    'file:private/pipeline.example.json',
    'local:private/pipeline.example.json',
    'private\\pipeline.example.json',
    '../peer-worktree/pipeline.example.json',
  ]) {
    const migrated = migrateV1ToV2(source, sourceRef);
    migrated.migration.sourceRecordRef = nonPortableRef;
    assert.ok(ids(migrated).includes('non_portable_tracked_ref'), nonPortableRef);
  }
});

test('all six v1 compatibility fixtures migrate to readable v2 records', () => {
  const directory = path.resolve(
    ROOT,
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples',
  );
  const files = fs
    .readdirSync(directory)
    .filter(name => name.endsWith('.example.json'))
    .sort();
  assert.equal(files.length, 6);
  for (const name of files) {
    const sourceRef = `artifacts/agent-loop/operation/workflow-pattern-execution/examples/${name}`;
    const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, sourceRef), 'utf8'));
    const migrated = migrateV1ToV2(source, sourceRef);
    assert.deepEqual(checkRecord(migrated), [], name);
    assert.equal(reportFor('<migration>', migrated).executable, false);
  }
});

test('adapter registry negative seam is visible to record validation', () => {
  const record =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ];
  const values = registries();
  values.delivery.adapters.at(-1).parentAdapterId = 'delivery.unknown';
  const { checkRecordV2 } = require('./check_workflow_pattern_execution_record_v2.cjs');
  assert.ok(
    checkRecordV2(record, values).some(item => item.id === 'registry_unknown_adapter_parent'),
  );
});

test('canonical fan-out lanes consume one shared input and hand off only to synthesis', () => {
  const record =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ];
  const lanes = record.executionUnits.filter(unit => unit.unitKind === 'lane');
  const synthesis = record.executionUnits.find(unit => unit.unitKind === 'synthesis');
  assert.ok(
    lanes.every(unit => JSON.stringify(unit.inputRefs) === JSON.stringify(lanes[0].inputRefs)),
  );
  assert.deepEqual(
    synthesis.inputRefs,
    lanes.flatMap(unit => unit.declaredOutputRefs),
  );
  assert.ok(
    record.handoffs.every(
      handoff =>
        lanes.some(unit => unit.unitRef === handoff.fromUnitRef) &&
        handoff.toUnitRef === synthesis.unitRef,
    ),
  );
});

test('pipeline validates and delivers only its configured terminal output', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  const allStageOutputs = record.executionUnits.flatMap(unit => unit.declaredOutputRefs);
  record.validation.candidateRefs = allStageOutputs;
  record.validation.candidateDigest = digestRefs(allStageOutputs);
  record.deliveryResolution.candidateRefs = allStageOutputs;
  record.deliveryResolution.candidateDigest = record.validation.candidateDigest;
  assert.ok(ids(record).includes('pipeline_terminal_output_mismatch'));
});

test('fan-out lanes require distinct owners even when receipts and settlement are relabeled', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  const lanes = record.executionUnits.filter(unit => unit.unitKind === 'lane');
  lanes[1].assigneeRef = lanes[0].assigneeRef;
  record.executionStrategy.evidence.unitReceipts.find(
    item => item.unitRef === lanes[1].unitRef,
  ).ownerRef = lanes[0].assigneeRef;
  rebindUnitResources(record, lanes[1].unitRef, lanes[0].assigneeRef);
  assert.ok(ids(record).includes('fan_out_lane_owner_collision'));
});

test('orchestration evidence correlates one Task Dispatch worker terminal and claim set per unit', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  const receipts = record.executionStrategy.evidence.unitReceipts;
  receipts[1] = clone(receipts[0]);
  assert.ok(ids(record).includes('orchestration_unit_receipt_coverage_mismatch'));

  const globallyReused = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  const [firstReceipt, secondReceipt] = globallyReused.executionStrategy.evidence.unitReceipts;
  for (const field of [
    'taskAcknowledgementRef',
    'outputDeliveryRef',
    'workerDoneAcceptanceRef',
    'dispatchClosureRef',
    'terminalDispositionRef',
  ])
    secondReceipt[field] = firstReceipt[field];
  secondReceipt.claimDispositionRefs = clone(firstReceipt.claimDispositionRefs);
  assert.ok(ids(globallyReused).includes('orchestration_unit_receipt_reuse'));

  const correlated = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json'
    ],
  );
  correlated.executionStrategy.evidence.unitReceipts[0].workerRef = 'worker:uncorrelated';
  assert.ok(ids(correlated).includes('orchestration_resource_universe_mismatch'));
});

test('expert route execution remains specialist-owned when settlement is relabeled', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/expert-pool.example.json'
    ],
  );
  const route = record.executionUnits[0];
  route.slotId = 'router';
  route.assigneeRef = record.responsibilityBindings.assignments.find(
    item => item.slotId === 'router',
  ).assigneeRefs[0];
  rebindUnitResources(record, route.unitRef, route.assigneeRef);
  assert.ok(ids(record).includes('expert_route_evidence_mismatch'));
});

test('generator config and validation criteria refs must be equal', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/generator-validator.example.json'
    ],
  );
  record.validation.criteriaRef = 'criteria:different';
  assert.ok(ids(record).includes('generator_criteria_mismatch'));
});

test('supervisor enforces workerCap task-worker mapping and task-to-synthesis handoffs', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  record.pattern.config.workerCap = 1;
  record.handoffs = [];
  const findingIds = ids(record);
  assert.ok(findingIds.includes('supervisor_worker_cap_exceeded'));
  assert.ok(findingIds.includes('supervisor_handoff_topology_mismatch'));
});

test('hierarchical delegation requires every child-to-parent local-synthesis handoff', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/hierarchical-delegation.example.json'
    ],
  );
  record.handoffs = [];
  assert.ok(ids(record).includes('hierarchy_handoff_topology_mismatch'));
});

test('accepted orchestration cannot reuse runtime receipts or self-declare unit-only resources', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  const reusedReceipt = record.executionStrategy.evidence.unitReceipts[0].dispatchClosureRef;
  record.validation.decision = 'accepted';
  record.validation.decisionEvidence = [
    {
      evidenceRef: reusedReceipt,
      evidenceType: 'validator_decision',
      validatorRef: record.validation.validatorRef,
      candidateDigest: record.validation.candidateDigest,
      criteriaRevision: record.validation.criteriaRevision,
    },
  ];
  record.lifecycle.accepted = { state: 'accepted', evidenceRefs: [reusedReceipt] };
  record.lifecycle.converged = { state: 'converged', evidenceRefs: ['evidence:converged'] };
  record.deliveryResolution.disposition = 'delivered';
  record.declaredResourceUniverse.resources = record.executionUnits.map(unit => ({
    resourceRef: `resource:${unit.unitRef}`,
    kind: 'execution_unit',
    ownerRef: unit.assigneeRef,
    expectedDisposition: 'settled',
  }));
  record.settlement.resources = record.declaredResourceUniverse.resources.map(resource => ({
    resourceRef: resource.resourceRef,
    kind: resource.kind,
    ownerRef: resource.ownerRef,
    disposition: resource.expectedDisposition,
    evidenceRef: `settlement:${resource.resourceRef}`,
  }));
  refreshResourceUniverse(record);
  const findingIds = ids(record);
  assert.ok(findingIds.includes('validation_runtime_receipt_reuse'));
  assert.ok(findingIds.includes('orchestration_resource_universe_mismatch'));
  for (const kind of ['task', 'dispatch', 'worker', 'terminal', 'claim'])
    assert.ok(findingIds.includes('orchestration_resource_kind_missing'), kind);
});

test('delivery preserves the exact validated candidate digest', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.deliveryResolution.candidateDigest = `sha256:${'0'.repeat(64)}`;
  assert.ok(ids(record).includes('delivery_candidate_identity_mismatch'));
});

test('all six kernels reject delivered before exact independent acceptance and convergence', () => {
  for (const [kernel, source] of canonicalV2Examples()) {
    const premature = clone(source);
    premature.deliveryResolution.disposition = 'delivered';
    assert.ok(
      ids(premature).includes('delivery_before_accepted_validation'),
      `${kernel.kernelId}:pending validation`,
    );

    const accepted = clone(source);
    acceptAndConverge(
      accepted,
      accepted.validation.candidateRefs,
      `evidence:independent-validation:${kernel.kernelId}`,
    );
    assert.deepEqual(checkRecord(accepted), [], `${kernel.kernelId}:delivered`);

    const notAccepted = clone(accepted);
    notAccepted.lifecycle.accepted = { state: 'not_reached', evidenceRefs: [] };
    notAccepted.lifecycle.converged = { state: 'not_reached', evidenceRefs: [] };
    assert.ok(
      ids(notAccepted).includes('delivery_before_accepted_validation'),
      `${kernel.kernelId}:not-reached acceptance`,
    );

    const notConverged = clone(accepted);
    notConverged.lifecycle.converged = { state: 'not_reached', evidenceRefs: [] };
    assert.ok(
      ids(notConverged).includes('delivery_before_accepted_validation'),
      `${kernel.kernelId}:not-reached convergence`,
    );

    for (const disposition of ['pending', 'ready', 'skipped', 'failed', 'blocked']) {
      const nonDelivery = clone(source);
      nonDelivery.deliveryResolution.disposition = disposition;
      assert.deepEqual(checkRecord(nonDelivery), [], `${kernel.kernelId}:${disposition}`);
    }
  }
});

test('lifecycle slots accept only their own reached state or not_reached', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  const slots = ['selected', 'activated', 'completed', 'accepted', 'converged'];
  for (const slot of slots)
    for (const foreignReachedState of slots.filter(candidate => candidate !== slot)) {
      const record = clone(source);
      record.lifecycle[slot] = {
        state: foreignReachedState,
        evidenceRefs: [`evidence:foreign:${slot}:${foreignReachedState}`],
      };
      assert.ok(
        ids(record).includes('lifecycle_slot_state_mismatch'),
        `${slot}:${foreignReachedState}: ${JSON.stringify(ids(record))}`,
      );
    }
});

test('lifecycle reached states form one monotone prefix', () => {
  const source =
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ];
  const slots = ['selected', 'activated', 'completed', 'accepted', 'converged'];
  for (let reachedIndex = 1; reachedIndex < slots.length; reachedIndex += 1) {
    const record = clone(source);
    for (const slot of slots) record.lifecycle[slot] = { state: 'not_reached', evidenceRefs: [] };
    const reachedSlot = slots[reachedIndex];
    record.lifecycle[reachedSlot] = {
      state: reachedSlot,
      evidenceRefs: [`evidence:${reachedSlot}`],
    };
    assert.ok(
      ids(record).includes('non_monotonic_lifecycle'),
      `${reachedSlot}: ${JSON.stringify(ids(record))}`,
    );
  }
});

test('settlement owner and disposition must equal the external resource declaration', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.settlement.resources[0].ownerRef = 'responsibility:delivery_owner';
  record.settlement.resources[1].disposition = 'retained';
  const findingIds = ids(record);
  assert.ok(findingIds.includes('settlement_resource_identity_mismatch'));
});

const kernelAdversaries = [
  {
    kernel: 'pipeline',
    ref: 'pipeline.example.json',
    expected: 'pipeline_stage_mismatch',
    mutate(record) {
      record.executionUnits.reverse();
    },
  },
  {
    kernel: 'fan_out_fan_in',
    ref: 'fan-out-fan-in.example.json',
    expected: 'fan_out_shared_input_mismatch',
    mutate(record) {
      const lanes = record.executionUnits.filter(unit => unit.unitKind === 'lane');
      lanes[1].inputRefs = lanes[0].declaredOutputRefs;
    },
  },
  {
    kernel: 'expert_pool',
    ref: 'expert-pool.example.json',
    expected: 'expert_route_evidence_mismatch',
    mutate(record) {
      record.pattern.config.rejectedCandidateReasons = [];
    },
  },
  {
    kernel: 'generator_validator',
    ref: 'generator-validator.example.json',
    expected: 'generator_unchanged_fingerprint_repeated',
    mutate(record) {
      const attempt = clone(record.executionUnits[0]);
      attempt.unitRef = 'attempt:2';
      attempt.attemptRevision = 1;
      attempt.declaredOutputRefs = ['output:attempt:2'];
      record.executionUnits.push(attempt);
      record.outputAccounting.entries.push({
        outputRef: 'output:attempt:2',
        state: 'present',
        presentEvidenceRef: 'evidence:output:attempt:2',
      });
    },
  },
  {
    kernel: 'supervisor',
    ref: 'supervisor.example.json',
    expected: 'supervisor_dynamic_task_set_mismatch',
    mutate(record) {
      delete record.executionUnits.find(unit => unit.unitKind === 'task').assignmentEvidenceRef;
    },
  },
  {
    kernel: 'hierarchical_delegation',
    ref: 'hierarchical-delegation.example.json',
    expected: 'hierarchy_topology_mismatch',
    mutate(record) {
      record.executionUnits.find(unit => unit.depth === 2).parentUnitRef = null;
    },
  },
];

for (const adversary of kernelAdversaries) {
  test(`${adversary.kernel} semantic validator rejects its adversarial topology`, () => {
    const record = clone(
      examples()[
        `artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/${adversary.ref}`
      ],
    );
    adversary.mutate(record);
    assert.ok(ids(record).includes(adversary.expected), JSON.stringify(ids(record)));
  });
}

test('selected strategy requires nonempty schema-valid capability evidence', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json'
    ],
  );
  record.executionStrategy.capabilityEvidenceRefs = [];
  record.executionStrategy.capabilityEvidence = {};
  const findingIds = ids(record);
  assert.ok(findingIds.includes('strategy_capability_evidence_missing'));
  assert.ok(findingIds.includes('strategy_capability_schema'));
});

test('validation candidate digest and criteria revision are exact invariants', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.validation.candidateDigest = `sha256:${'0'.repeat(64)}`;
  record.validation.criteriaRevision = null;
  assert.ok(ids(record).includes('validation_identity_mismatch'));
});

test('convergence rejects unknown resources even when overall claims settled', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json'
    ],
  );
  record.lifecycle.accepted = { state: 'accepted', evidenceRefs: ['evidence:accepted'] };
  record.lifecycle.converged = { state: 'converged', evidenceRefs: ['evidence:converged'] };
  record.validation.decision = 'accepted';
  record.validation.decisionEvidence = [
    {
      evidenceRef: 'evidence:validation',
      evidenceType: 'validator_decision',
      validatorRef: record.validation.validatorRef,
      candidateDigest: record.validation.candidateDigest,
      criteriaRevision: record.validation.criteriaRevision,
    },
  ];
  record.lifecycle.accepted.evidenceRefs = ['evidence:validation'];
  record.deliveryResolution.disposition = 'delivered';
  record.settlement.resources[0].disposition = 'unknown';
  const findingIds = ids(record);
  assert.ok(findingIds.includes('settlement_overall_mismatch'));
  assert.ok(findingIds.includes('convergence_without_settlement'));
});

test('third-party responsibility profile bindings must resolve exactly', () => {
  const record = clone(
    examples()[
      'artifacts/agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json'
    ],
  );
  record.responsibilityBindings.assignments.find(item => item.slotId === 'validator').assigneeRefs =
    ['responsibility:generic-validator'];
  assert.ok(ids(record).includes('responsibility_profile_mismatch'));
});

test('migration rejects invalid v1 and never promotes compatibility output as accepted evidence', () => {
  const sourceRef =
    'artifacts/agent-loop/operation/workflow-pattern-execution/examples/pipeline.example.json';
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, sourceRef), 'utf8'));
  const invalid = clone(source);
  invalid.deliveryHandoff.validatedCandidateRef = 'output:not-the-validated-candidate';
  assert.throws(() => migrateV1ToV2(invalid, sourceRef), /v1 source validation failed/);

  const migrated = migrateV1ToV2(source, sourceRef);
  assert.equal(reportFor('<migration>', migrated).acceptedAsEvidence, false);
  assert.equal(JSON.stringify(migrated).includes('legacy-present:'), false);
  assert.ok(
    migrated.outputAccounting.entries.every(entry =>
      entry.presentEvidenceRef.includes('#/completionEvidence/presentOutputRefs/'),
    ),
  );
});

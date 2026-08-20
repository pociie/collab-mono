#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { checkRecord, reportFor } = require('./check_workflow_pattern_execution_record.cjs');
const { buildExamples } = require('./build_v2_examples.cjs');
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
  delete record.executionStrategy.evidence.dispatchClosureRefs;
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
      record.settlement.declaredResourceRefs.push('resource:attempt:2');
      record.settlement.resources.push({
        resourceRef: 'resource:attempt:2',
        kind: 'execution_unit',
        ownerRef: 'responsibility:generator',
        disposition: 'settled',
        evidenceRef: 'settlement:attempt:2',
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
  record.validation.decisionEvidenceRefs = ['evidence:validation'];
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

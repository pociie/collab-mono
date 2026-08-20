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

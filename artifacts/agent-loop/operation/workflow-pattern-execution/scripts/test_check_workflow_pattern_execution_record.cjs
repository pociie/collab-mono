'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  CANONICAL_PATTERNS,
  DELIVERY_ADAPTERS,
  catalogFindings,
  checkRecord,
  computedDigest,
} = require('./check_workflow_pattern_execution_record.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLE = path.join(PACKAGE, 'examples/fan-out-fan-in.example.json');
const VOCABULARY = path.resolve(
  PACKAGE,
  '../../../loop-architecture/package/harness-phase-contract/vocabularies/phase-pattern-selection-vocabulary.json',
);

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return checkRecord(record).map(finding => finding.id);
}

function patternFor(patternId) {
  const record = clone(loadJson(EXAMPLE));
  if (patternId === 'pipeline') {
    record.pattern = {
      patternId,
      stages: [
        {
          stageRef: 'stage:collect',
          ownerRef: 'owner:collector',
          inputRefs: ['input:workflow-contract:r2'],
          outputRef: 'output:authority-lane-packet:r2',
          dependsOn: [],
        },
        {
          stageRef: 'stage:synthesize',
          ownerRef: 'owner:synthesis',
          inputRefs: ['output:authority-lane-packet:r2'],
          outputRef: 'output:contract-review-synthesis:r2',
          dependsOn: ['stage:collect'],
        },
      ],
      terminalOutputRef: 'output:contract-review-synthesis:r2',
      stopPolicyRef: 'policy:stop-at-first-invalid-stage:v1',
    };
  } else if (patternId === 'expert_pool') {
    record.pattern = {
      patternId,
      candidates: [
        {
          specialistRef: 'specialist:authority',
          capabilityRef: 'capability:authority-review',
          routeReasonRef: 'route-reason:authority-selected',
          disposition: 'selected',
        },
        {
          specialistRef: 'specialist:lifecycle',
          capabilityRef: 'capability:lifecycle-review',
          routeReasonRef: 'route-reason:lifecycle-rejected',
          disposition: 'rejected',
        },
      ],
      selectedSpecialistRef: 'specialist:authority',
      routeDecisionRef: 'decision:expert-route:r2',
      rejectedCandidateRefs: ['specialist:lifecycle'],
      fallbackRef: 'fallback:coordinator-only:r2',
      specialistOutputRef: 'output:authority-lane-packet:r2',
    };
  } else if (patternId === 'generator_validator') {
    record.pattern = {
      patternId,
      generatorRef: 'owner:generator',
      validatorRef: 'owner:independent-validation',
      criteriaRef: 'criteria:lossless-contract-fan-in:r2',
      maxRevisions: 2,
      stopPolicyRef: 'policy:bounded-generator-validator:v1',
      unchangedFingerprintAction: 'replan',
      attempts: [
        {
          revision: 0,
          candidateRef: 'output:contract-review-synthesis:r2',
          candidateDigest:
            'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
          validatorDecisionRef: 'decision:independent-validation:accepted:r2',
          decision: 'accepted',
        },
      ],
    };
  } else if (patternId === 'supervisor') {
    record.pattern = {
      patternId,
      supervisorRef: 'owner:coordination',
      dynamicAssignmentRuleRef: 'policy:dynamic-assignment:r2',
      workerCap: 2,
      maxTasks: 4,
      interruptionPolicyRef: 'policy:freeze-supervisor-task-set:v1',
      aggregationOwnerRef: 'owner:synthesis',
      synthesisOutputRef: 'output:contract-review-synthesis:r2',
      tasks: [
        {
          taskRef: 'task:authority-lane:r2',
          assignmentRef: 'assignment:authority-lane',
          outputRef: 'output:authority-lane-packet:r2',
          disposition: 'accepted',
        },
      ],
    };
  } else if (patternId === 'hierarchical_delegation') {
    record.pattern = {
      patternId,
      rootOwnerRef: 'owner:coordination',
      maxDepth: 2,
      maxChildrenPerParent: 2,
      escalationPolicyRef: 'policy:hierarchy-escalation:v1',
      finalSynthesisRef: 'output:contract-review-synthesis:r2',
      levels: [
        {
          level: 1,
          ownerRef: 'owner:coordination',
          parentOwnerRef: null,
          subareaRefs: ['subarea:contract-review'],
          localSynthesisRef: 'output:root-local-synthesis:r2',
        },
        {
          level: 2,
          ownerRef: 'owner:authority-lane',
          parentOwnerRef: 'owner:coordination',
          subareaRefs: ['subarea:authority-review'],
          localSynthesisRef: 'output:authority-lane-packet:r2',
        },
      ],
    };
  }
  record.deliveryHandoff.adapterId = DELIVERY_ADAPTERS[patternId];
  return redigest(record);
}

test('valid repeatable fan-out/fan-in example is accepted', () => {
  assert.deepEqual(checkRecord(loadJson(EXAMPLE)), []);
});

test('closed catalog matches all six canonical pattern ids', () => {
  const vocabularyPatterns = loadJson(VOCABULARY)
    .patterns.map(pattern => pattern.id)
    .sort();
  assert.deepEqual([...CANONICAL_PATTERNS].sort(), vocabularyPatterns);
  assert.deepEqual(catalogFindings(), []);
});

for (const patternId of CANONICAL_PATTERNS) {
  test(`${patternId} discriminated record is represented and accepted`, () => {
    const record = patternId === 'fan_out_fan_in' ? loadJson(EXAMPLE) : patternFor(patternId);
    assert.deepEqual(checkRecord(record), []);
  });
}

test('record digest is stable across object key order', () => {
  const record = loadJson(EXAMPLE);
  const reordered = Object.fromEntries(Object.entries(record).reverse());
  assert.equal(computedDigest(record), computedDigest(reordered));
});

test('fan-out/fan-in rejects a missing immutable shared input', () => {
  const record = clone(loadJson(EXAMPLE));
  delete record.pattern.sharedInputRef;
  delete record.pattern.sharedInputDigest;
  redigest(record);
  assert.ok(ids(record).includes('fan_out_shared_input_missing'));
});

test('fan-out/fan-in rejects one lane only', () => {
  const record = clone(loadJson(EXAMPLE));
  record.pattern.lanes = record.pattern.lanes.slice(0, 1);
  record.pattern.aggregation.classifications = record.pattern.aggregation.classifications.slice(
    0,
    1,
  );
  record.pattern.concurrencyCap = 1;
  redigest(record);
  assert.ok(ids(record).includes('fan_out_lane_count_insufficient'));
});

test('fan-in rejects missing classification and dissent retention', () => {
  const record = clone(loadJson(EXAMPLE));
  record.pattern.aggregation.classifications = record.pattern.aggregation.classifications.slice(
    0,
    1,
  );
  record.pattern.aggregation.dissentRefs = [];
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('fan_in_classification_incomplete'));
  assert.ok(findings.includes('fan_in_dissent_missing'));
});

test('fan-out rejects aliased worker and output refs', () => {
  const record = clone(loadJson(EXAMPLE));
  record.pattern.lanes[1].workerRef = record.pattern.lanes[0].workerRef;
  record.pattern.lanes[1].outputRef = record.pattern.lanes[0].outputRef;
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('aliased_worker'));
  assert.ok(findings.includes('aliased_output'));
});

test('worker_done cannot be reused as acceptance evidence', () => {
  const record = clone(loadJson(EXAMPLE));
  const workerDoneRef = record.completionEvidence.workerDoneRefs[0];
  record.validation.validatorDecisionRef = workerDoneRef;
  record.deliveryHandoff.validationDecisionRef = workerDoneRef;
  redigest(record);
  assert.ok(ids(record).includes('worker_done_as_acceptance'));
});

test('generator-validator rejects an unbounded revision loop', () => {
  const record = patternFor('generator_validator');
  delete record.pattern.maxRevisions;
  redigest(record);
  assert.ok(ids(record).includes('unbounded_generator_loop'));
});

test('supervisor rejects missing finite worker and Task caps', () => {
  const record = patternFor('supervisor');
  delete record.pattern.workerCap;
  delete record.pattern.maxTasks;
  redigest(record);
  assert.ok(ids(record).includes('unbounded_supervisor'));
});

test('hierarchical delegation rejects missing finite depth and branching caps', () => {
  const record = patternFor('hierarchical_delegation');
  delete record.pattern.maxDepth;
  delete record.pattern.maxChildrenPerParent;
  redigest(record);
  assert.ok(ids(record).includes('unbounded_hierarchy'));
});

test('unknown pattern is rejected', () => {
  const record = clone(loadJson(EXAMPLE));
  record.pattern.patternId = 'mesh_consensus';
  record.deliveryHandoff.adapterId = 'delivery.pipeline.v1';
  redigest(record);
  assert.ok(ids(record).includes('unknown_pattern'));
});

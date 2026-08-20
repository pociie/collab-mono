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
const PATTERN_EXAMPLES = {
  pipeline: path.join(PACKAGE, 'examples/pipeline.example.json'),
  fan_out_fan_in: EXAMPLE,
  expert_pool: path.join(PACKAGE, 'examples/expert-pool.example.json'),
  generator_validator: path.join(PACKAGE, 'examples/generator-validator.example.json'),
  supervisor: path.join(PACKAGE, 'examples/supervisor.example.json'),
  hierarchical_delegation: path.join(PACKAGE, 'examples/hierarchical-delegation.example.json'),
};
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

function configurePositiveEvidence(record, patternId, configuration) {
  const candidateDigest = 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  const validatorOwnerRef = configuration.validatorOwnerRef || 'owner:independent-validation';
  record.input.exactOutputRefs = configuration.outputRefs;
  record.input.promptQuality.contracts = [
    {
      ...clone(record.input.promptQuality.contracts[2]),
      consumerRef: `assignment:${patternId}:producer`,
      stageRef: `stage:${patternId}:produce`,
      contractRef: `prompt-contract:${patternId}:producer:r2`,
      knowledgeProjectionRef: `knowledge-projection:${patternId}:producer:r2`,
    },
    {
      ...clone(record.input.promptQuality.contracts[3]),
      consumerRef: `assignment:${patternId}:independent-validator`,
      stageRef: `stage:${patternId}:independent-validation`,
      contractRef: `prompt-contract:${patternId}:independent-validation:r2`,
      knowledgeProjectionRef: `knowledge-projection:${patternId}:validator:r2`,
    },
  ];
  record.waves = configuration.waves;
  record.handoffs = [
    {
      handoffRef: `handoff:${patternId}:candidate-to-validator:r2`,
      fromOwnerRef: configuration.synthesisOwnerRef,
      toOwnerRef: validatorOwnerRef,
      payloadRef: configuration.candidateRef,
      payloadDigest: candidateDigest,
      sendReceiptRef: `receipt:${patternId}:validation-handoff-sent`,
      acknowledgementRef: `receipt:${patternId}:validator-candidate-acknowledged`,
      reconciliationRef: `reconciliation:${patternId}:validation-active`,
      disposition: 'acknowledged',
    },
  ];
  record.completionEvidence = {
    requiredOutputRefs: configuration.outputRefs,
    presentOutputRefs: configuration.outputRefs,
    terminalClassificationRefs: [`classification:${patternId}:completed`],
    workerDoneRefs: [`signal:${patternId}:worker-done`],
  };
  record.validation = {
    validatorOwnerRef,
    independentFromRefs: [...new Set([...configuration.contributingOwnerRefs, 'owner:delivery'])],
    candidateRef: configuration.candidateRef,
    candidateDigest,
    outputRefs: [configuration.candidateRef],
    criteriaRef: configuration.criteriaRef || `criteria:${patternId}:r2`,
    validatorDecisionRef: `decision:${patternId}:independent-validation:accepted:r2`,
    decision: 'accepted',
    evidenceRefs: [`validation:${patternId}:requirements:r2`],
  };
  record.checkpointRecovery.checkpointRefs = [`checkpoint:${patternId}:completed:r2`];
  record.checkpointRecovery.retryFingerprintRef = `fingerprint:${patternId}:r2`;
  record.observation.patternObservationRef = `observation:${patternId}:r2`;
  record.deliveryHandoff = {
    ...record.deliveryHandoff,
    adapterId: DELIVERY_ADAPTERS[patternId],
    validatedCandidateRef: configuration.candidateRef,
    validatedCandidateDigest: candidateDigest,
    validatedOutputRefs: [configuration.candidateRef],
    validationDecisionRef: record.validation.validatorDecisionRef,
    handoffRef: `handoff:${patternId}:validated-candidate-to-delivery:r2`,
  };
  record.settlement = {
    overall: 'settled',
    resources: configuration.settlementResources,
  };
  record.lifecycle.activated.evidenceRefs = [`receipt:${patternId}:activated`];
  record.lifecycle.completed.evidenceRefs = configuration.outputRefs;
  record.lifecycle.accepted.evidenceRefs = [record.validation.validatorDecisionRef];
  record.lifecycle.converged.evidenceRefs = [
    record.deliveryHandoff.handoffRef,
    `settlement:${patternId}:r2`,
  ];
  return redigest(record);
}

function patternFor(patternId) {
  const record = clone(loadJson(EXAMPLE));
  record.patternExecutionRef = `pattern-execution:${patternId}:r2`;
  record.objective.phaseRef = `phase:${patternId}:r2`;
  let configuration;
  if (patternId === 'pipeline') {
    record.pattern = {
      patternId,
      stages: [
        {
          stageRef: 'stage:collect',
          ownerRef: 'owner:collector',
          inputRefs: ['input:workflow-contract:r2'],
          outputRef: 'output:pipeline-collected-evidence:r2',
          dependsOn: [],
        },
        {
          stageRef: 'stage:synthesize',
          ownerRef: 'owner:pipeline-synthesis',
          inputRefs: ['output:pipeline-collected-evidence:r2'],
          outputRef: 'output:pipeline-synthesis:r2',
          dependsOn: ['stage:collect'],
        },
      ],
      terminalOutputRef: 'output:pipeline-synthesis:r2',
      stopPolicyRef: 'policy:stop-at-first-invalid-stage:v1',
    };
    configuration = {
      outputRefs: ['output:pipeline-collected-evidence:r2', 'output:pipeline-synthesis:r2'],
      candidateRef: 'output:pipeline-synthesis:r2',
      synthesisOwnerRef: 'owner:pipeline-synthesis',
      contributingOwnerRefs: ['owner:collector', 'owner:pipeline-synthesis'],
      waves: [
        {
          waveRef: 'wave:pipeline:collect:r2',
          ordinal: 1,
          assignmentRefs: ['assignment:pipeline:collector'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:pipeline:collect-started',
          completionReceiptRef: 'receipt:pipeline:collect-completed',
          outputRefs: ['output:pipeline-collected-evidence:r2'],
          disposition: 'completed',
        },
        {
          waveRef: 'wave:pipeline:synthesize:r2',
          ordinal: 2,
          assignmentRefs: ['assignment:pipeline:synthesis'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:pipeline:synthesis-started',
          completionReceiptRef: 'receipt:pipeline:synthesis-completed',
          outputRefs: ['output:pipeline-synthesis:r2'],
          disposition: 'completed',
        },
      ],
      settlementResources: [
        {
          resourceRef: 'resource:pipeline-execution:r2',
          kind: 'other',
          ownerRef: 'owner:pipeline-synthesis',
          disposition: 'settled',
          receiptRef: 'receipt:pipeline:resources-settled',
        },
      ],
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
      specialistOutputRef: 'output:expert-authority-review:r2',
    };
    configuration = {
      outputRefs: ['output:expert-authority-review:r2'],
      candidateRef: 'output:expert-authority-review:r2',
      synthesisOwnerRef: 'specialist:authority',
      contributingOwnerRefs: ['specialist:authority'],
      waves: [
        {
          waveRef: 'wave:expert-pool:selected-specialist:r2',
          ordinal: 1,
          assignmentRefs: ['assignment:expert-pool:selected-specialist'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:expert-pool:specialist-started',
          completionReceiptRef: 'receipt:expert-pool:specialist-completed',
          outputRefs: ['output:expert-authority-review:r2'],
          disposition: 'completed',
        },
      ],
      settlementResources: [
        {
          resourceRef: 'worker:expert-pool-selected:r2',
          kind: 'worker',
          ownerRef: 'specialist:authority',
          disposition: 'settled',
          receiptRef: 'receipt:expert-pool:worker-released',
        },
      ],
    };
  } else if (patternId === 'generator_validator') {
    record.pattern = {
      patternId,
      generatorRef: 'owner:generator',
      validatorRef: 'owner:generator-independent-validation',
      criteriaRef: 'criteria:generator-validator:r2',
      maxRevisions: 2,
      stopPolicyRef: 'policy:bounded-generator-validator:v1',
      unchangedFingerprintAction: 'replan',
      unchangedFingerprintStopRouteRef: 'route:generator-validator:replan:r2',
      attempts: [
        {
          revision: 0,
          candidateRef: 'output:generator-candidate:r2',
          candidateDigest:
            'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
          fingerprintRef: 'fingerprint:generator-candidate:accepted:r2',
          validatorDecisionRef: 'decision:generator_validator:independent-validation:accepted:r2',
          decision: 'accepted',
        },
      ],
    };
    configuration = {
      outputRefs: ['output:generator-candidate:r2'],
      candidateRef: 'output:generator-candidate:r2',
      synthesisOwnerRef: 'owner:generator',
      contributingOwnerRefs: ['owner:generator'],
      validatorOwnerRef: 'owner:generator-independent-validation',
      criteriaRef: 'criteria:generator-validator:r2',
      waves: [
        {
          waveRef: 'wave:generator-validator:generate:r2',
          ordinal: 1,
          assignmentRefs: ['assignment:generator-validator:generator'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:generator-validator:generation-started',
          completionReceiptRef: 'receipt:generator-validator:generation-completed',
          outputRefs: ['output:generator-candidate:r2'],
          disposition: 'completed',
        },
      ],
      settlementResources: [
        {
          resourceRef: 'process:generator-validator:r2',
          kind: 'process',
          ownerRef: 'owner:generator',
          disposition: 'settled',
          receiptRef: 'receipt:generator-validator:process-settled',
        },
      ],
    };
  } else if (patternId === 'supervisor') {
    record.pattern = {
      patternId,
      supervisorRef: 'owner:supervisor',
      dynamicAssignmentRuleRef: 'policy:dynamic-assignment:r2',
      workerCap: 2,
      maxTasks: 4,
      interruptionPolicyRef: 'policy:freeze-supervisor-task-set:v1',
      aggregationOwnerRef: 'owner:supervisor-synthesis',
      synthesisOutputRef: 'output:supervisor-synthesis:r2',
      tasks: [
        {
          taskRef: 'task:supervisor-discovered:r2',
          assignmentRef: 'assignment:supervisor-discovered',
          outputRef: 'output:supervisor-task-packet:r2',
          disposition: 'accepted',
        },
      ],
    };
    configuration = {
      outputRefs: ['output:supervisor-task-packet:r2', 'output:supervisor-synthesis:r2'],
      candidateRef: 'output:supervisor-synthesis:r2',
      synthesisOwnerRef: 'owner:supervisor-synthesis',
      contributingOwnerRefs: ['owner:supervisor', 'owner:supervisor-synthesis'],
      waves: [
        {
          waveRef: 'wave:supervisor:dynamic-task:r2',
          ordinal: 1,
          assignmentRefs: ['assignment:supervisor-discovered'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:supervisor:task-started',
          completionReceiptRef: 'receipt:supervisor:task-completed',
          outputRefs: ['output:supervisor-task-packet:r2', 'output:supervisor-synthesis:r2'],
          disposition: 'completed',
        },
      ],
      settlementResources: [
        {
          resourceRef: 'task:supervisor-discovered:r2',
          kind: 'task',
          ownerRef: 'owner:supervisor',
          disposition: 'settled',
          receiptRef: 'receipt:supervisor:task-settled',
        },
      ],
    };
  } else if (patternId === 'hierarchical_delegation') {
    record.pattern = {
      patternId,
      rootOwnerRef: 'owner:hierarchy-root',
      maxDepth: 2,
      maxChildrenPerParent: 2,
      escalationPolicyRef: 'policy:hierarchy-escalation:v1',
      finalSynthesisRef: 'output:hierarchy-final-synthesis:r2',
      levels: [
        {
          level: 1,
          ownerRef: 'owner:hierarchy-root',
          parentOwnerRef: null,
          subareaRefs: ['subarea:contract-review'],
          localSynthesisRef: 'output:hierarchy-final-synthesis:r2',
          childSynthesisRefs: ['output:hierarchy-authority-packet:r2'],
        },
        {
          level: 2,
          ownerRef: 'owner:hierarchy-authority-lane',
          parentOwnerRef: 'owner:hierarchy-root',
          subareaRefs: ['subarea:authority-review'],
          localSynthesisRef: 'output:hierarchy-authority-packet:r2',
          childSynthesisRefs: [],
        },
      ],
    };
    configuration = {
      outputRefs: ['output:hierarchy-authority-packet:r2', 'output:hierarchy-final-synthesis:r2'],
      candidateRef: 'output:hierarchy-final-synthesis:r2',
      synthesisOwnerRef: 'owner:hierarchy-root',
      contributingOwnerRefs: ['owner:hierarchy-root', 'owner:hierarchy-authority-lane'],
      waves: [
        {
          waveRef: 'wave:hierarchy:leaf:r2',
          ordinal: 1,
          assignmentRefs: ['assignment:hierarchy:authority-lane'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:hierarchy:leaf-started',
          completionReceiptRef: 'receipt:hierarchy:leaf-completed',
          outputRefs: ['output:hierarchy-authority-packet:r2'],
          disposition: 'completed',
        },
        {
          waveRef: 'wave:hierarchy:root-synthesis:r2',
          ordinal: 2,
          assignmentRefs: ['assignment:hierarchy:root-synthesis'],
          concurrencyCap: 1,
          startReceiptRef: 'receipt:hierarchy:root-started',
          completionReceiptRef: 'receipt:hierarchy:root-completed',
          outputRefs: ['output:hierarchy-final-synthesis:r2'],
          disposition: 'completed',
        },
      ],
      settlementResources: [
        {
          resourceRef: 'resource:hierarchical-delegation:r2',
          kind: 'other',
          ownerRef: 'owner:hierarchy-root',
          disposition: 'settled',
          receiptRef: 'receipt:hierarchy:resources-settled',
        },
      ],
    };
  }
  return configurePositiveEvidence(record, patternId, configuration);
}

test('valid repeatable fan-out/fan-in example is accepted', () => {
  assert.deepEqual(checkRecord(loadJson(EXAMPLE)), []);
});

test('complete optional research provenance is accepted', () => {
  const record = clone(loadJson(EXAMPLE));
  record.input.researchProvenance = {
    researchPacketRef: 'research-packet:artifact-domain:r1',
    researchPacketDigest: `sha256:${'1'.repeat(64)}`,
    workApplicationRef: 'work-application:artifact-domain:r1',
    workApplicationDigest: `sha256:${'2'.repeat(64)}`,
    workflowProjectionRef: 'workflow-projection:artifact-domain:r1',
    workflowProjectionDigest: `sha256:${'3'.repeat(64)}`,
    workflowCandidateRef: record.input.candidateRef,
    workflowCandidateDigest: record.input.candidateDigest,
    acceptedClaimRefs: ['claim:artifact-domain:r1'],
    routeDecisionRef: 'route-decision:artifact-domain:r1',
    routeDecisionDigest: `sha256:${'4'.repeat(64)}`,
    routeDecisionRevisionRef: 'route-revision:artifact-domain:r1',
    researchJoinRef: 'join:research-workflow:r1',
  };
  redigest(record);
  assert.deepEqual(checkRecord(record), []);
});

test('research provenance candidate mismatch is rejected', () => {
  const record = clone(loadJson(EXAMPLE));
  record.input.researchProvenance = {
    researchPacketRef: 'research-packet:artifact-domain:r1',
    researchPacketDigest: `sha256:${'1'.repeat(64)}`,
    workApplicationRef: 'work-application:artifact-domain:r1',
    workApplicationDigest: `sha256:${'2'.repeat(64)}`,
    workflowProjectionRef: 'workflow-projection:artifact-domain:r1',
    workflowProjectionDigest: `sha256:${'3'.repeat(64)}`,
    workflowCandidateRef: 'workflow-candidate:mismatch',
    workflowCandidateDigest: `sha256:${'a'.repeat(64)}`,
    acceptedClaimRefs: ['claim:artifact-domain:r1'],
    routeDecisionRef: 'route-decision:artifact-domain:r1',
    routeDecisionDigest: `sha256:${'4'.repeat(64)}`,
    routeDecisionRevisionRef: 'route-revision:artifact-domain:r1',
    researchJoinRef: 'join:research-workflow:r1',
  };
  redigest(record);
  const findings = ids(record);
  assert(findings.includes('research_candidate_ref_mismatch'));
  assert(findings.includes('research_candidate_digest_mismatch'));
});

test('partial research provenance is rejected by the closed schema', () => {
  const record = clone(loadJson(EXAMPLE));
  record.input.researchProvenance = { researchPacketRef: 'research-packet:partial' };
  redigest(record);
  assert(ids(record).includes('schema'));
});

test('closed catalog matches all six canonical pattern ids', () => {
  const vocabularyPatterns = loadJson(VOCABULARY)
    .patterns.map(pattern => pattern.id)
    .sort();
  assert.deepEqual([...CANONICAL_PATTERNS].sort(), vocabularyPatterns);
  assert.deepEqual(catalogFindings(), []);
});

for (const patternId of CANONICAL_PATTERNS) {
  test(`${patternId} committed example is represented and accepted`, () => {
    const record = loadJson(PATTERN_EXAMPLES[patternId]);
    assert.equal(record.pattern.patternId, patternId);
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

test('activation and runtime operation receipts cannot be lifecycle acceptance evidence', () => {
  const source = loadJson(EXAMPLE);
  for (const runtimeCompletionRef of [
    source.input.capabilityLifecycleProbe.placementReceiptRef,
    source.input.capabilityLifecycleProbe.taskAcknowledgementRef,
    source.completionEvidence.workerDoneRefs[0],
    source.pattern.lanes[0].dispatchEvidence.workerDoneAcceptanceRef,
    source.waves[0].completionReceiptRef,
    source.lifecycle.completed.evidenceRefs[0],
  ]) {
    const record = clone(source);
    record.validation.evidenceRefs = [runtimeCompletionRef];
    record.lifecycle.accepted.evidenceRefs = [runtimeCompletionRef];
    redigest(record);
    assert.ok(
      ids(record).includes('runtime_completion_as_acceptance'),
      `expected ${runtimeCompletionRef} to be rejected as acceptance evidence`,
    );
  }
});

test('lifecycle acceptance evidence must be allowed by the validation contract', () => {
  const record = clone(loadJson(EXAMPLE));
  record.lifecycle.accepted.evidenceRefs = ['evidence:uncontracted-acceptance:r2'];
  redigest(record);
  assert.ok(ids(record).includes('acceptance_evidence_not_allowed'));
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

test('later positive lifecycle states reject a negative earlier state', () => {
  const record = clone(loadJson(EXAMPLE));
  record.lifecycle.activated.state = 'not_activated';
  redigest(record);
  assert.ok(ids(record).includes('non_monotonic_lifecycle'));
});

test('later positive lifecycle states reject an absent earlier state', () => {
  const record = clone(loadJson(EXAMPLE));
  delete record.lifecycle.activated;
  redigest(record);
  assert.ok(ids(record).includes('non_monotonic_lifecycle'));
});

test('validation owner is independent from synthesis and every contributor', () => {
  const record = clone(loadJson(EXAMPLE));
  record.validation.validatorOwnerRef = record.pattern.aggregation.synthesisOwnerRef;
  record.validation.independentFromRefs = [record.pattern.lanes[0].ownerRef];
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('validator_owner_not_independent'));
  assert.ok(findings.includes('validator_independence_coverage_incomplete'));
});

test('delivery rejects a candidate identity different from the validated output', () => {
  const record = clone(loadJson(EXAMPLE));
  record.deliveryHandoff.validatedCandidateRef = 'output:unvalidated-substitute:r2';
  record.deliveryHandoff.validatedCandidateDigest =
    'sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc';
  record.deliveryHandoff.validatedOutputRefs = ['output:unvalidated-substitute:r2'];
  redigest(record);
  assert.ok(ids(record).includes('delivery_validated_candidate_mismatch'));
});

test('settlement covers declared runtime and claim resources', () => {
  const record = clone(loadJson(EXAMPLE));
  record.settlement.resources = record.settlement.resources.filter(
    resource => resource.resourceRef !== record.pattern.lanes[0].dispatchEvidence.taskRef,
  );
  redigest(record);
  assert.ok(ids(record).includes('settlement_inventory_incomplete'));
});

test('settled Task and worker resources bind their declared activation owner', () => {
  const cases = [
    {
      record: loadJson(EXAMPLE),
      resourceRef: 'task:authority-lane:r2',
      mismatchedOwnerRef: 'owner:lifecycle-lane',
    },
    {
      record: loadJson(EXAMPLE),
      resourceRef: 'worker:lifecycle-lane:r2',
      mismatchedOwnerRef: 'owner:authority-lane',
    },
    {
      record: patternFor('supervisor'),
      resourceRef: 'task:supervisor-discovered:r2',
      mismatchedOwnerRef: 'owner:supervisor-synthesis',
    },
  ];
  for (const testCase of cases) {
    const record = clone(testCase.record);
    const resource = record.settlement.resources.find(
      candidate => candidate.resourceRef === testCase.resourceRef,
    );
    resource.ownerRef = testCase.mismatchedOwnerRef;
    redigest(record);
    assert.ok(
      ids(record).includes('settlement_owner_mismatch'),
      `expected ${testCase.resourceRef} owner mismatch to be rejected`,
    );
  }
});

test('retained resources require a sanitized retained-reason ref', () => {
  const record = clone(loadJson(EXAMPLE));
  record.settlement.overall = 'retained';
  record.settlement.resources[0].disposition = 'retained';
  record.settlement.resources[0].retainedReasonRef = '/tmp/raw-retained-reason.txt';
  record.settlement.resources[0].wakeConditionRef = 'condition:owner-resumes-task';
  redigest(record);
  assert.ok(ids(record).includes('retained_reason_ref_missing_or_unsafe'));
});

test('fan-out rejects aliased Task and Dispatch refs across lanes', () => {
  const record = clone(loadJson(EXAMPLE));
  record.pattern.lanes[1].dispatchEvidence.taskRef =
    record.pattern.lanes[0].dispatchEvidence.taskRef;
  record.pattern.lanes[1].dispatchEvidence.dispatchRef =
    record.pattern.lanes[0].dispatchEvidence.dispatchRef;
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('aliased_task'));
  assert.ok(findings.includes('aliased_dispatch'));
});

test('every pattern-declared output remains in the exact and required output contracts', () => {
  for (const outputRef of [
    'output:authority-lane-packet:r2',
    'output:contract-review-synthesis:r2',
  ]) {
    const record = clone(loadJson(EXAMPLE));
    record.input.exactOutputRefs = record.input.exactOutputRefs.filter(ref => ref !== outputRef);
    record.completionEvidence.requiredOutputRefs =
      record.completionEvidence.requiredOutputRefs.filter(ref => ref !== outputRef);
    record.completionEvidence.presentOutputRefs =
      record.completionEvidence.presentOutputRefs.filter(ref => ref !== outputRef);
    redigest(record);
    assert.ok(
      ids(record).includes('declared_output_contract_mismatch'),
      `expected ${outputRef} omission to be rejected`,
    );
  }
});

test('a typed terminal classification may account for a required non-present lane output', () => {
  const record = clone(loadJson(EXAMPLE));
  record.completionEvidence.presentOutputRefs = record.completionEvidence.presentOutputRefs.filter(
    ref => ref !== 'output:lifecycle-lane-packet:r2',
  );
  redigest(record);
  assert.deepEqual(checkRecord(record), []);
});

test('pipeline terminal output is the final ordered stage output used by validation and delivery', () => {
  const record = patternFor('pipeline');
  const earlierOutputRef = record.pattern.stages[0].outputRef;
  record.pattern.terminalOutputRef = earlierOutputRef;
  record.validation.candidateRef = earlierOutputRef;
  record.validation.outputRefs = [earlierOutputRef];
  record.deliveryHandoff.validatedCandidateRef = earlierOutputRef;
  record.deliveryHandoff.validatedOutputRefs = [earlierOutputRef];
  redigest(record);
  assert.ok(ids(record).includes('pipeline_terminal_output_mismatch'));
});

test('supervisor rejects aliased Task and Task output refs despite one settlement entry', () => {
  const record = patternFor('supervisor');
  record.pattern.tasks.push({
    ...clone(record.pattern.tasks[0]),
    assignmentRef: 'assignment:supervisor-second-discovered',
  });
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('aliased_task'));
  assert.ok(findings.includes('aliased_output'));
});

test('generator-validator rejects repeated unchanged rejected candidate fingerprints', () => {
  const record = patternFor('generator_validator');
  const rejected = {
    revision: 0,
    candidateRef: 'output:rejected-generator-candidate:r2',
    candidateDigest: 'sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    fingerprintRef: 'fingerprint:unchanged-generator-rejection:r2',
    validatorDecisionRef: 'decision:generator-rejected:0:r2',
    decision: 'rejected',
  };
  record.pattern.attempts = [
    rejected,
    {
      ...rejected,
      revision: 1,
      validatorDecisionRef: 'decision:generator-rejected:1:r2',
    },
  ];
  redigest(record);
  assert.ok(ids(record).includes('repeated_rejected_generator_candidate'));
});

test('generator-validator requires a declared unchanged-fingerprint stop route', () => {
  const record = patternFor('generator_validator');
  delete record.pattern.unchangedFingerprintStopRouteRef;
  redigest(record);
  assert.ok(ids(record).includes('generator_stop_route_missing'));
});

test('hierarchical delegation rejects invalid root, parent, branching, and synthesis topology', () => {
  const record = patternFor('hierarchical_delegation');
  record.pattern.maxChildrenPerParent = 1;
  record.pattern.levels.push({
    level: 2,
    ownerRef: 'owner:second-valid-lane',
    parentOwnerRef: 'owner:hierarchy-root',
    subareaRefs: ['subarea:second-review'],
    localSynthesisRef: 'output:second-lane-packet:r2',
    childSynthesisRefs: [],
  });
  record.pattern.levels.push({
    level: 2,
    ownerRef: 'owner:orphaned-lane',
    parentOwnerRef: 'owner:missing-parent',
    subareaRefs: ['subarea:orphaned-review'],
    localSynthesisRef: 'output:orphaned-lane-packet:r2',
    childSynthesisRefs: [],
  });
  record.pattern.levels[0].parentOwnerRef = 'owner:authority-lane';
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('hierarchy_root_invalid'));
  assert.ok(findings.includes('hierarchy_parent_not_earlier'));
  assert.ok(findings.includes('hierarchy_branching_exceeded'));
  assert.ok(findings.includes('hierarchy_parent_synthesis_incomplete'));
});

test('hierarchical delegation rejects depth beyond the declared bound', () => {
  const record = patternFor('hierarchical_delegation');
  record.pattern.levels[0].childSynthesisRefs = ['output:hierarchy-authority-packet:r2'];
  record.pattern.levels[1].childSynthesisRefs = ['output:hierarchy-depth-three:r2'];
  record.pattern.levels.push({
    level: 3,
    ownerRef: 'owner:hierarchy-depth-three',
    parentOwnerRef: 'owner:hierarchy-authority-lane',
    subareaRefs: ['subarea:depth-three-review'],
    localSynthesisRef: 'output:hierarchy-depth-three:r2',
    childSynthesisRefs: [],
  });
  redigest(record);
  assert.ok(ids(record).includes('hierarchy_depth_exceeded'));
});

test('hierarchical delegation rejects collapsed local synthesis identities', () => {
  const record = patternFor('hierarchical_delegation');
  const sharedSynthesisRef = record.pattern.levels[0].localSynthesisRef;
  const collapsedSynthesisRef = record.pattern.levels[1].localSynthesisRef;
  record.pattern.levels[0].childSynthesisRefs = [sharedSynthesisRef];
  record.pattern.levels[1].localSynthesisRef = sharedSynthesisRef;
  record.input.exactOutputRefs = record.input.exactOutputRefs.filter(
    ref => ref !== collapsedSynthesisRef,
  );
  record.completionEvidence.requiredOutputRefs =
    record.completionEvidence.requiredOutputRefs.filter(ref => ref !== collapsedSynthesisRef);
  record.completionEvidence.presentOutputRefs = record.completionEvidence.presentOutputRefs.filter(
    ref => ref !== collapsedSynthesisRef,
  );
  record.waves[0].outputRefs = [sharedSynthesisRef];
  redigest(record);
  assert.ok(ids(record).includes('hierarchy_local_synthesis_alias'));
});

for (const [label, unsafeRef] of [
  ['Unix absolute', '/tmp/prompt-contract.json'],
  ['home-relative', '~/prompt-contract.json'],
  ['Windows drive', 'C:\\prompt-contract.json'],
  ['Windows UNC', '\\\\server\\share\\prompt-contract.json'],
  ['file URI', 'file:///tmp/prompt-contract.json'],
  ['local scheme', 'local:prompt-contract:r2'],
]) {
  test(`prompt bindings reject ${label} contract refs`, () => {
    const record = clone(loadJson(EXAMPLE));
    record.input.promptQuality.contracts[0].contractRef = unsafeRef;
    redigest(record);
    assert.ok(ids(record).includes('unsafe_prompt_reference'));
  });
}

test('prompt bindings preserve stable repository and knowledge refs', () => {
  const record = clone(loadJson(EXAMPLE));
  record.input.promptQuality.contracts[0].contractRef =
    'artifacts/loop-architecture/package/prompt-engineering-contract/README.md';
  record.input.promptQuality.contracts[0].knowledgeProjectionRef =
    'knowledge:projection:authority-lane:r2';
  redigest(record);
  assert.deepEqual(checkRecord(record), []);
});

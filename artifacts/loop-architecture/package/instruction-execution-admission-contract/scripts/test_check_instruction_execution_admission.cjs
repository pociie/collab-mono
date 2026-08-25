'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const {
  checkAdmission,
  computedDigest,
  currentCatalogDigest,
} = require('./check_instruction_execution_admission.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const MATRIX_PATH = path.join(PACKAGE_ROOT, 'fixtures/six-mode-admission-matrix.json');
const INCIDENT_PATH = path.join(PACKAGE_ROOT, 'examples/missing-worker-done.incident.json');
const CHECKER_PATH = path.join(__dirname, 'check_instruction_execution_admission.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function digest(packet) {
  packet.integrity.packetDigest = computedDigest(packet);
  return packet;
}

function target(mutationIntent = 'bounded_write') {
  return {
    requestedTaskRootRef: 'workspace:synthetic-task-root',
    observedTaskRootRef: 'workspace:synthetic-task-root',
    requestedWorktreeRef: 'worktree:synthetic-one',
    observedWorktreeRef: 'worktree:synthetic-one',
    requestedHead: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    observedHead: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    requestedTree: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    observedTree: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    mutationIntent,
    writePaths: mutationIntent === 'none' ? [] : ['artifact:synthetic-output'],
  };
}

function assignment(id, dependencies = []) {
  return {
    assignmentRef: `assignment:${id}`,
    taskRef: `task:${id}`,
    dispatchRef: `dispatch:${id}`,
    ownerRef: `owner:${id}`,
    role: id,
    inputAcknowledged: true,
    dependencyRefs: dependencies,
  };
}

function plan() {
  return {
    sourcePlan: {
      ref: 'plan:synthetic-roadmap',
      digest: 'sha256:2222222222222222222222222222222222222222222222222222222222222222',
      revision: 'roadmap-rev-4',
    },
    sourcePhase: {
      ref: 'phase:synthetic-phase-0',
      digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      phaseId: 'phase-0',
      revision: 'phase-0-rev-4',
      state: 'completed',
    },
    canonicalState: {
      ref: 'state:synthetic',
      digest: 'sha256:3333333333333333333333333333333333333333333333333333333333333333',
      phaseId: 'phase-1',
      revision: 'phase-rev-3',
      state: 'ready',
    },
    phaseId: 'phase-1',
    planRevision: 'roadmap-rev-4',
    phaseRevision: 'phase-rev-3',
    predecessorDisposition: 'transitioned',
    checkpointRef: 'checkpoint:synthetic',
    checkpointDigest: 'sha256:9999999999999999999999999999999999999999999999999999999999999999',
    revisionBound: true,
    stopBound: true,
    transitionChain: [
      {
        ref: 'transition:planned-ready',
        digest: 'sha256:4444444444444444444444444444444444444444444444444444444444444444',
        fromPhaseId: 'phase-0',
        fromRevision: 'phase-0-rev-4',
        fromState: 'completed',
        toPhaseId: 'phase-1',
        toRevision: 'phase-rev-3',
        toState: 'ready',
        snapshotDigest: 'sha256:5555555555555555555555555555555555555555555555555555555555555555',
        snapshotRef: 'snapshot:phase-1-ready',
      },
    ],
  };
}

function evidenceBindingsForRef(ref) {
  if (ref.startsWith('plan:')) return ['source_plan'];
  if (ref.startsWith('phase:')) return ['source_phase'];
  if (ref.startsWith('state:')) return ['source_phase', 'canonical_phase'];
  if (ref.startsWith('checkpoint:')) return ['checkpoint'];
  if (ref.startsWith('transition:')) return ['transition'];
  if (ref.startsWith('snapshot:')) return ['transition_snapshot'];
  if (ref.startsWith('intake:')) return ['intake_readiness'];
  if (ref.startsWith('authority:')) return ['effect_authority', 'session_owner'];
  if (ref.startsWith('capability:read:')) return ['capability_read'];
  if (ref.startsWith('capability:observe:')) return ['capability_observe'];
  if (ref.startsWith('capability:session-control:')) return ['capability_session_control'];
  if (ref.startsWith('capability:write:')) return ['capability_write'];
  if (ref === 'owner:synthetic-coordinator') return ['aggregation_owner'];
  if (ref.startsWith('owner:pre-existing')) return ['retention_owner'];
  if (ref.startsWith('owner:')) return ['assignment_owner'];
  if (ref.startsWith('wake:')) return ['wake_condition'];
  if (ref.startsWith('validation:')) return ['validation'];
  if (ref === 'receipt:synthetic-response' || ref === 'receipt:synthetic-signal') {
    return ['completion_signal'];
  }
  if (ref.startsWith('receipt:signal:')) return ['assignment_completion'];
  if (ref.startsWith('receipt:dispatch:')) return ['dispatch_completion'];
  if (ref.startsWith('receipt:fallback:')) return ['fallback'];
  if (ref === 'receipt:synthetic-release') return ['release'];
  if (ref.startsWith('receipt:settlement:') || ref.includes('retention')) {
    return ['resource_settlement'];
  }
  return [];
}

function evidence(
  ref,
  digestValue,
  origin = 'owner_source',
  second = '00',
  bindingKinds = evidenceBindingsForRef(ref),
) {
  return {
    ref,
    digest: digestValue,
    ...(bindingKinds.length ? { bindingKinds } : {}),
    origin,
    observedAt: `2026-08-13T00:00:${second}Z`,
    fresh: true,
  };
}

function addEvidence(packet, item) {
  packet.evidence.push(item);
}

function pendingOrchestrationResources(assignments) {
  return assignments.flatMap(item => [
    {
      resourceRef: item.taskRef,
      resourceType: 'task',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'pending',
      settlementReceiptRef: null,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
    {
      resourceRef: item.dispatchRef,
      resourceType: 'dispatch',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'pending',
      settlementReceiptRef: null,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
  ]);
}

function addPreExistingRetainedResource(packet, suffix = 'external-review') {
  const receiptRef = `receipt:pre-existing-retention:${suffix}`;
  const ownerRef = `owner:pre-existing-retention:${suffix}`;
  const wakeRef = `wake:${suffix}-complete`;
  packet.resources.push({
    resourceRef: `resource:pre-existing-terminal:${suffix}`,
    resourceType: 'terminal',
    lifecycleScope: 'pre_existing',
    assignmentRef: null,
    settlement: 'retained',
    settlementReceiptRef: receiptRef,
    retentionOwnerRef: ownerRef,
    retentionReason: 'awaiting_external_review',
    wakeConditionRef: wakeRef,
  });
  addEvidence(
    packet,
    evidence(
      receiptRef,
      'sha256:1515151515151515151515151515151515151515151515151515151515151515',
      'provider_readback',
      '26',
    ),
  );
  addEvidence(
    packet,
    evidence(
      ownerRef,
      'sha256:1616161616161616161616161616161616161616161616161616161616161616',
      'owner_source',
      '27',
    ),
  );
  addEvidence(
    packet,
    evidence(
      wakeRef,
      'sha256:1717171717171717171717171717171717171717171717171717171717171717',
      'owner_source',
      '28',
    ),
  );
}

function advancePlanToPostExecution(packet) {
  const transitions = [
    ['ready', 'executing', '7', 'a'],
    ['executing', 'candidate', '8', 'b'],
    ['candidate', 'validating', '9', 'c'],
  ];
  for (const [fromState, toState, digestDigit, snapshotDigit] of transitions) {
    const transition = {
      ref: `transition:${fromState}-${toState}`,
      digest: `sha256:${digestDigit.repeat(64)}`,
      fromPhaseId: packet.plan.canonicalState.phaseId,
      fromRevision: packet.plan.canonicalState.revision,
      fromState,
      toPhaseId: packet.plan.canonicalState.phaseId,
      toRevision: packet.plan.canonicalState.revision,
      toState,
      snapshotDigest: `sha256:${snapshotDigit.repeat(64)}`,
      snapshotRef: `snapshot:${toState}`,
    };
    packet.plan.transitionChain.push(transition);
    addEvidence(packet, evidence(transition.ref, transition.digest, 'runtime_observation', '10'));
    addEvidence(
      packet,
      evidence(transition.snapshotRef, transition.snapshotDigest, 'runtime_observation', '11'),
    );
  }
  packet.plan.canonicalState.state = 'validating';
}

function settlePostExecution(packet) {
  packet.evaluationStage = 'post_execution';
  if (packet.plan) advancePlanToPostExecution(packet);
  packet.output.delivered = true;
  packet.output.validationRefs = ['validation:synthetic-independent'];
  packet.completion.signalType = packet.mode === 'orchestration' ? 'worker_done' : 'result';
  packet.completion.signalObserved = true;
  packet.completion.signalReceiptRef = 'receipt:synthetic-signal';
  packet.completion.dispatchCompleted = packet.assignments.length > 0;
  packet.completion.releaseDisposition =
    packet.assignments.length > 0 ? 'released' : 'not_applicable';
  packet.completion.releaseReceiptRefs =
    packet.assignments.length > 0 ? ['receipt:synthetic-release'] : [];
  packet.completion.assignmentReceipts = packet.assignments.map(item => ({
    assignmentRef: item.assignmentRef,
    taskRef: item.taskRef,
    dispatchRef: item.dispatchRef,
    signalReceiptRef: `receipt:signal:${item.role}`,
    dispatchCompletionReceiptRef: `receipt:dispatch:${item.role}`,
    fallbackReceiptRef: null,
  }));
  packet.resources = packet.assignments.flatMap(item => [
    {
      resourceRef: item.taskRef,
      resourceType: 'task',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'completed',
      settlementReceiptRef: `receipt:settlement:task:${item.role}`,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
    {
      resourceRef: item.dispatchRef,
      resourceType: 'dispatch',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'completed',
      settlementReceiptRef: `receipt:settlement:dispatch:${item.role}`,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
  ]);
  addEvidence(
    packet,
    evidence(
      'validation:synthetic-independent',
      'sha256:1212121212121212121212121212121212121212121212121212121212121212',
      'validator',
      '20',
    ),
  );
  addEvidence(
    packet,
    evidence(
      packet.completion.signalReceiptRef,
      'sha256:1313131313131313131313131313131313131313131313131313131313131313',
      'runtime_observation',
      '21',
    ),
  );
  if (packet.completion.releaseReceiptRefs.length) {
    addEvidence(
      packet,
      evidence(
        packet.completion.releaseReceiptRefs[0],
        'sha256:1414141414141414141414141414141414141414141414141414141414141414',
        'runtime_observation',
        '22',
      ),
    );
  }
  packet.completion.assignmentReceipts.forEach((receipt, position) => {
    addEvidence(
      packet,
      evidence(
        receipt.signalReceiptRef,
        `sha256:${String(position + 3).repeat(64)}`,
        'runtime_observation',
        '23',
      ),
    );
    addEvidence(
      packet,
      evidence(
        receipt.dispatchCompletionReceiptRef,
        `sha256:${String(position + 5).repeat(64)}`,
        'runtime_observation',
        '24',
      ),
    );
  });
  packet.resources.forEach((resource, position) => {
    addEvidence(
      packet,
      evidence(
        resource.settlementReceiptRef,
        `sha256:${String((position % 9) + 1).repeat(64)}`,
        'runtime_observation',
        '25',
      ),
    );
  });
  return digest(packet);
}

function basePacket(mode) {
  const executable = ['single_task', 'loop', 'orchestration', 'session_control'].includes(mode);
  const packet = {
    kind: 'instruction-execution-admission/v1',
    schemaVersion: 1,
    packetId: `packet:${mode}`,
    revision: 'rev-1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
    evaluationStage: mode === 'communication' ? 'post_execution' : 'pre_execution',
    instruction: {
      instructionId: `instruction:${mode}`,
      revision: 'rev-1',
      contentDigest: 'sha256:1111111111111111111111111111111111111111111111111111111111111111',
    },
    mode,
    catalog: {
      ref: 'artifacts/loop-architecture/package/ai-execution-mode-operation-catalog.json',
      digest: currentCatalogDigest(),
    },
    target:
      mode === 'communication'
        ? null
        : target(
            mode === 'investigation'
              ? 'none'
              : mode === 'session_control'
                ? 'session_action'
                : 'bounded_write',
          ),
    authority: {
      effectRequested: executable,
      writerAuthority: ['single_task', 'loop', 'orchestration'].includes(mode),
      effectAuthorityRef: executable ? 'authority:synthetic-owner' : null,
      capabilityEvidenceRefs: executable ? ['capability:write:synthetic'] : [],
      selfAttestationOnly: false,
    },
    intake: ['single_task', 'loop', 'orchestration', 'session_control'].includes(mode)
      ? {
          ref: 'intake:synthetic-v2',
          digest: 'sha256:dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
          kind: 'issue-execution-intake/v2',
          decision: 'execute_now',
        }
      : null,
    plan: ['loop', 'orchestration'].includes(mode) ? plan() : null,
    assignments: ['single_task', 'loop'].includes(mode)
      ? [assignment('writer')]
      : mode === 'orchestration'
        ? [assignment('producer'), assignment('validator', ['assignment:producer'])]
        : [],
    aggregationOwnerRef: mode === 'orchestration' ? 'owner:synthetic-coordinator' : null,
    output: {
      contractRef: ['single_task', 'loop', 'orchestration'].includes(mode)
        ? 'output:synthetic'
        : null,
      delivered: mode === 'communication',
      validationRefs: [],
    },
    completion: {
      signalType: mode === 'communication' ? 'response' : 'none',
      signalObserved: mode === 'communication',
      signalReceiptRef: mode === 'communication' ? 'receipt:synthetic-response' : null,
      dispatchCompleted: false,
      assignmentReceipts: [],
      releaseReceiptRefs: [],
      releaseDisposition: 'not_applicable',
    },
    resources: [],
    sessionControl:
      mode === 'session_control'
        ? {
            sessionRef: 'session:synthetic',
            action: 'resume',
            currentRevision: 'rev-1',
            expectedRevision: 'rev-1',
            ownerAuthorityRef: 'authority:synthetic-owner',
          }
        : null,
    evidence: [],
    integrity: {
      canonicalization: 'sorted-json-without-packet-digest/v1',
      packetDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
  };
  addEvidence(
    packet,
    evidence(
      executable ? 'authority:synthetic-owner' : 'source:synthetic-owner',
      'sha256:6666666666666666666666666666666666666666666666666666666666666666',
    ),
  );
  if (executable) {
    const capabilityRef =
      mode === 'session_control'
        ? 'capability:session-control:synthetic'
        : 'capability:write:synthetic';
    packet.authority.capabilityEvidenceRefs = [capabilityRef];
    addEvidence(
      packet,
      evidence(
        capabilityRef,
        'sha256:eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
        'runtime_observation',
        '01',
      ),
    );
  }
  if (packet.intake) {
    addEvidence(packet, evidence(packet.intake.ref, packet.intake.digest, 'validator', '02'));
  }
  packet.assignments.forEach((item, position) => {
    addEvidence(
      packet,
      evidence(
        item.ownerRef,
        `sha256:${String(position + 1).repeat(64)}`,
        'owner_source',
        `0${position + 3}`,
      ),
    );
  });
  if (packet.aggregationOwnerRef) {
    addEvidence(
      packet,
      evidence(
        packet.aggregationOwnerRef,
        'sha256:abababababababababababababababababababababababababababababababab',
        'owner_source',
        '05',
      ),
    );
  }
  if (packet.plan) {
    for (const [record, origin] of [
      [packet.plan.sourcePlan, 'owner_source'],
      [packet.plan.sourcePhase, 'runtime_observation'],
      [packet.plan.canonicalState, 'runtime_observation'],
    ]) {
      addEvidence(packet, evidence(record.ref, record.digest, origin, '06'));
    }
    addEvidence(
      packet,
      evidence(
        packet.plan.checkpointRef,
        packet.plan.checkpointDigest,
        'runtime_observation',
        '07',
      ),
    );
    for (const transition of packet.plan.transitionChain) {
      addEvidence(packet, evidence(transition.ref, transition.digest, 'runtime_observation', '08'));
      addEvidence(
        packet,
        evidence(transition.snapshotRef, transition.snapshotDigest, 'runtime_observation', '09'),
      );
    }
  }
  if (mode === 'communication') {
    addEvidence(
      packet,
      evidence(
        packet.completion.signalReceiptRef,
        'sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
        'runtime_observation',
        '01',
      ),
    );
  }
  if (mode === 'orchestration') {
    packet.resources = pendingOrchestrationResources(packet.assignments);
  }
  if (mode === 'session_control') packet.target.writePaths = [];
  return digest(packet);
}

function upgradeToV2(packet) {
  packet.kind = 'instruction-execution-admission/v2';
  packet.schemaVersion = 2;
  packet.assignments.forEach((item, position) => {
    item.inputTransportReceiptRef = `receipt:input-transport:${item.role}`;
    item.workerTaskAcknowledgementRef = `receipt:task-ack:${item.role}`;
    item.acknowledgedInstructionDigest = packet.instruction.contentDigest;
    addEvidence(
      packet,
      evidence(
        item.inputTransportReceiptRef,
        `sha256:${String(position + 6).repeat(64)}`,
        'runtime_observation',
        '31',
        ['input_transport'],
      ),
    );
    addEvidence(
      packet,
      evidence(
        item.workerTaskAcknowledgementRef,
        `sha256:${String(position + 7).repeat(64)}`,
        'provider_readback',
        '32',
        ['task_acknowledgement'],
      ),
    );
  });
  if (packet.mode === 'orchestration') {
    packet.capabilityProbe = {
      ref: 'probe:synthetic-orchestration',
      digest: 'sha256:abababababababababababababababababababababababababababababababab',
      adapterFingerprint: 'adapter-orca-version-1',
      placement: 'verified',
      taskAcknowledgement: 'verified',
      outputDelivery: 'verified',
      workerDone: 'verified',
      dispatchClosure: 'verified',
      resourceDisposition: 'verified',
    };
    addEvidence(
      packet,
      evidence(packet.capabilityProbe.ref, packet.capabilityProbe.digest, 'validator', '33', [
        'capability_probe',
      ]),
    );
    packet.runtimeConvergence =
      packet.evaluationStage === 'pre_execution'
        ? null
        : {
            ref: 'report:synthetic-runtime-convergence',
            digest: 'sha256:cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd',
            kind: 'runtime-operation-convergence-report/v2',
            decision: 'converged',
          };
    if (packet.runtimeConvergence) {
      addEvidence(
        packet,
        evidence(
          packet.runtimeConvergence.ref,
          packet.runtimeConvergence.digest,
          'validator',
          '34',
          ['runtime_convergence'],
        ),
      );
    }
  } else {
    packet.capabilityProbe = null;
    packet.runtimeConvergence = null;
  }
  return digest(packet);
}

function validPacketForEvidenceRole(role) {
  if (
    [
      'source_plan',
      'source_phase',
      'canonical_phase',
      'checkpoint',
      'transition',
      'transition_snapshot',
    ].includes(role)
  ) {
    return basePacket('loop');
  }
  if (
    ['intake_readiness', 'effect_authority', 'capability_write', 'assignment_owner'].includes(role)
  ) {
    return basePacket('single_task');
  }
  if (role === 'aggregation_owner') return basePacket('orchestration');
  if (role === 'session_owner') return basePacket('session_control');
  if (['retention_owner', 'wake_condition'].includes(role)) {
    const packet = basePacket('single_task');
    addPreExistingRetainedResource(packet, `role-${role}`);
    return digest(packet);
  }
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  if (role === 'fallback') {
    const receipt = packet.completion.assignmentReceipts[0];
    receipt.signalReceiptRef = null;
    receipt.fallbackReceiptRef = 'receipt:fallback:role-table';
    addEvidence(
      packet,
      evidence(
        receipt.fallbackReceiptRef,
        'sha256:3131313131313131313131313131313131313131313131313131313131313131',
        'provider_readback',
        '36',
      ),
    );
  }
  return digest(packet);
}

function mutate(packet, mutation) {
  switch (mutation) {
    case 'none':
      break;
    case 'add_target':
      packet.target = target('none');
      break;
    case 'grant_writer_authority':
      packet.authority.writerAuthority = true;
      break;
    case 'remove_task_acknowledgement':
      packet.assignments[0].inputAcknowledged = false;
      break;
    case 'break_transition_chain':
      packet.plan.transitionChain.push({
        ...packet.plan.transitionChain[0],
        ref: 'transition:gap-completed',
        digest: 'sha256:7777777777777777777777777777777777777777777777777777777777777777',
        fromState: 'accepted',
        toState: 'completed',
        snapshotDigest: 'sha256:8888888888888888888888888888888888888888888888888888888888888888',
      });
      break;
    case 'remove_second_assignment':
      {
        const removed = packet.assignments.pop();
        packet.resources = packet.resources.filter(
          resource => resource.assignmentRef !== removed.assignmentRef,
        );
      }
      break;
    case 'drift_session_revision':
      packet.sessionControl.expectedRevision = 'rev-2';
      break;
    default:
      throw new Error(`unknown fixture mutation ${mutation}`);
  }
  return digest(packet);
}

const matrix = JSON.parse(fs.readFileSync(MATRIX_PATH, 'utf8'));

test('fixture has exactly six positive and six negative mode cases', () => {
  assert.equal(matrix.catalogDigest, currentCatalogDigest());
  assert.equal(matrix.cases.filter(item => item.polarity === 'positive').length, 6);
  assert.equal(matrix.cases.filter(item => item.polarity === 'negative').length, 6);
  assert.deepEqual([...new Set(matrix.cases.map(item => item.mode))].sort(), [
    'communication',
    'investigation',
    'loop',
    'orchestration',
    'session_control',
    'single_task',
  ]);
});

for (const fixture of matrix.cases) {
  test(`matrix ${fixture.caseId}`, () => {
    const report = checkAdmission(mutate(basePacket(fixture.mode), fixture.mutation));
    assert.equal(report.decision, fixture.expectedDecision, JSON.stringify(report));
    assert.equal(report.acceptedAsEvidence, false);
    assert.equal(report.authorityEffect, 'none');
    if (fixture.expectedFinding) {
      assert.ok(
        report.findings.some(item => item.id === fixture.expectedFinding),
        JSON.stringify(report),
      );
    } else {
      assert.equal(report.operationallyVerified, true, JSON.stringify(report));
    }
  });
}

test('catalog digest drift is a structural failure', () => {
  const packet = basePacket('single_task');
  packet.catalog.digest = 'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
  digest(packet);
  const report = checkAdmission(packet);
  assert.equal(report.structurallyValid, false);
  assert.ok(report.findings.some(item => item.id === 'catalog_digest_mismatch'));
});

test('requested and observed Task Root, worktree, HEAD, and tree mismatch are not admitted', () => {
  const packet = basePacket('single_task');
  packet.target.observedTaskRootRef = 'workspace:synthetic-other-root';
  packet.target.observedWorktreeRef = 'worktree:synthetic-other';
  packet.target.observedHead = 'cccccccccccccccccccccccccccccccccccccccc';
  packet.target.observedTree = 'dddddddddddddddddddddddddddddddddddddddd';
  const report = checkAdmission(digest(packet));
  const ids = report.findings.map(item => item.id);
  assert.equal(report.decision, 'not_admitted');
  assert.ok(ids.includes('requested_observed_task_root_mismatch'));
  assert.ok(ids.includes('requested_observed_worktree_mismatch'));
  assert.ok(ids.includes('requested_observed_head_mismatch'));
  assert.ok(ids.includes('requested_observed_tree_mismatch'));
});

test('pre-execution packet rejects post-effect evidence', () => {
  const packet = basePacket('single_task');
  packet.output.delivered = true;
  packet.completion.signalObserved = true;
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted');
  assert.ok(report.findings.some(item => item.id === 'post_effect_preflight'));
});

test('missing task acknowledgement requires context', () => {
  const packet = basePacket('single_task');
  packet.assignments[0].inputAcknowledged = false;
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'require_context');
  assert.ok(report.findings.some(item => item.id === 'task_acknowledgement_missing'));
});

test('completed Phase 0 canonical projection transitions to Phase 1 ready while roadmap stays rev4', () => {
  const packet = basePacket('loop');
  const report = checkAdmission(packet);
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.equal(packet.plan.sourcePhase.state, 'completed');
  assert.equal(packet.plan.sourcePhase.phaseId, 'phase-0');
  assert.equal(packet.plan.planRevision, 'roadmap-rev-4');
  assert.equal(packet.plan.canonicalState.phaseId, 'phase-1');
  assert.equal(packet.plan.canonicalState.state, 'ready');
  assert.equal(packet.plan.phaseRevision, 'phase-rev-3');
});

test('source/canonical revision drift, transition gap, and reused snapshot are distinct', () => {
  const packet = basePacket('loop');
  packet.plan.sourcePlan.revision = 'roadmap-rev-5';
  packet.plan.canonicalState.revision = 'phase-rev-4';
  packet.plan.transitionChain.push({
    ...packet.plan.transitionChain[0],
    ref: 'transition:gap',
    digest: 'sha256:7777777777777777777777777777777777777777777777777777777777777777',
    fromState: 'accepted',
    toState: 'completed',
  });
  const ids = checkAdmission(digest(packet)).findings.map(item => item.id);
  assert.ok(ids.includes('source_plan_revision_drift'));
  assert.ok(ids.includes('canonical_phase_revision_drift'));
  assert.ok(ids.includes('transition_chain_gap'));
  assert.ok(ids.includes('transition_snapshot_reused'));
});

test('loop and orchestration inherit writer and effect-authority requirements', () => {
  for (const mode of ['loop', 'orchestration']) {
    const packet = basePacket(mode);
    packet.authority.effectRequested = false;
    packet.authority.writerAuthority = false;
    packet.authority.effectAuthorityRef = null;
    packet.authority.capabilityEvidenceRefs = [];
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'require_context', JSON.stringify(report));
    assert.ok(
      report.findings.some(item => item.id === 'writer_context_missing'),
      JSON.stringify(report),
    );
  }
});

test('fresh same-projection pre-execution loop permits explicit no predecessor', () => {
  const packet = basePacket('loop');
  packet.plan.sourcePhase = clone(packet.plan.canonicalState);
  packet.plan.predecessorDisposition = 'not_applicable';
  packet.plan.transitionChain = [];
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.notEqual(packet.plan.planRevision, packet.plan.phaseRevision);
  assert.equal(packet.plan.sourcePlan.revision, packet.plan.planRevision);
  assert.equal(packet.plan.sourcePhase.revision, packet.plan.phaseRevision);
});

test('changed projection and phase-transition stages require transition evidence', () => {
  const changed = basePacket('loop');
  changed.plan.transitionChain = [];
  let report = checkAdmission(digest(changed));
  assert.ok(report.findings.some(item => item.id === 'transition_chain_missing'));

  const phaseTransition = basePacket('loop');
  phaseTransition.plan.sourcePhase = clone(phaseTransition.plan.canonicalState);
  phaseTransition.plan.predecessorDisposition = 'not_applicable';
  phaseTransition.plan.transitionChain = [];
  phaseTransition.evaluationStage = 'phase_transition';
  report = checkAdmission(digest(phaseTransition));
  assert.ok(report.findings.some(item => item.id === 'transition_chain_missing'));
});

test('evidence index rejects missing, stale, ambiguous, mismatched, and wrong-origin entries', () => {
  const cases = [
    [
      'evidence_ref_missing',
      'require_context',
      packet => {
        packet.evidence = packet.evidence.filter(item => item.ref !== 'capability:write:synthetic');
        packet.evidence.push(
          evidence(
            'capability:unrelated',
            'sha256:2121212121212121212121212121212121212121212121212121212121212121',
            'runtime_observation',
            '29',
          ),
        );
      },
    ],
    [
      'evidence_stale',
      'not_admitted',
      packet => {
        packet.evidence.find(item => item.ref === 'capability:write:synthetic').fresh = false;
      },
    ],
    [
      'duplicate_evidence_ref',
      'not_admitted',
      packet => packet.evidence.push(clone(packet.evidence[0])),
    ],
    [
      'evidence_digest_mismatch',
      'not_admitted',
      packet => {
        packet.evidence.find(item => item.ref === packet.plan.checkpointRef).digest =
          'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
      },
    ],
    [
      'evidence_origin_invalid',
      'not_admitted',
      packet => {
        packet.evidence.find(item => item.ref === packet.plan.sourcePlan.ref).origin =
          'self_report';
      },
    ],
  ];
  for (const [expected, expectedDecision, mutateEvidence] of cases) {
    const packet = basePacket('loop');
    mutateEvidence(packet);
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, expectedDecision, JSON.stringify(report));
    assert.ok(
      report.findings.some(item => item.id === expected),
      `${expected}: ${JSON.stringify(report)}`,
    );
  }
});

test('missing evidence role requires context while a relabelled ref with the wrong role is unsafe', () => {
  const missingRole = basePacket('loop');
  delete missingRole.evidence.find(item => item.ref === missingRole.plan.sourcePlan.ref)
    .bindingKinds;
  let report = checkAdmission(digest(missingRole));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'evidence_binding_missing'),
    JSON.stringify(report),
  );

  const relabelledRef = basePacket('loop');
  const sourceEvidence = relabelledRef.evidence.find(
    item => item.ref === relabelledRef.plan.sourcePlan.ref,
  );
  sourceEvidence.ref = 'validation:relabelled-as-plan';
  sourceEvidence.bindingKinds = ['validation'];
  relabelledRef.plan.sourcePlan.ref = sourceEvidence.ref;
  report = checkAdmission(digest(relabelledRef));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'evidence_role_mismatch'),
    JSON.stringify(report),
  );
});

test('every consumed evidence role rejects an unrelated declared binding', () => {
  const roles = [
    'source_plan',
    'source_phase',
    'canonical_phase',
    'checkpoint',
    'transition',
    'transition_snapshot',
    'intake_readiness',
    'effect_authority',
    'capability_write',
    'assignment_owner',
    'aggregation_owner',
    'session_owner',
    'retention_owner',
    'wake_condition',
    'validation',
    'completion_signal',
    'assignment_completion',
    'dispatch_completion',
    'fallback',
    'release',
    'resource_settlement',
  ];
  for (const role of roles) {
    const packet = validPacketForEvidenceRole(role);
    const baseline = checkAdmission(packet);
    assert.equal(
      baseline.decision,
      'report_only_candidate',
      `${role} baseline: ${JSON.stringify(baseline)}`,
    );
    const consumed = packet.evidence.find(item => item.bindingKinds?.includes(role));
    assert.ok(consumed, `missing valid fixture evidence for ${role}`);
    consumed.bindingKinds = [role === 'source_plan' ? 'validation' : 'source_plan'];
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'not_admitted', `${role}: ${JSON.stringify(report)}`);
    assert.ok(
      report.findings.some(item => item.id === 'evidence_role_mismatch'),
      `${role}: ${JSON.stringify(report)}`,
    );
  }
});

test('missing role binding is context before execution and denied after execution or at transition', () => {
  const pre = basePacket('single_task');
  delete pre.evidence.find(item => item.bindingKinds?.includes('capability_write')).bindingKinds;
  let report = checkAdmission(digest(pre));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_binding_missing'));

  const post = basePacket('orchestration');
  settlePostExecution(post);
  delete post.evidence.find(item => item.bindingKinds?.includes('validation')).bindingKinds;
  report = checkAdmission(digest(post));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_binding_missing'));

  const transition = basePacket('loop');
  settlePostExecution(transition);
  transition.evaluationStage = 'phase_transition';
  delete transition.evidence.find(item => item.bindingKinds?.includes('transition')).bindingKinds;
  report = checkAdmission(digest(transition));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_binding_missing'));
});

test('intake/authority and transition/snapshot evidence roles remain distinct', () => {
  const reusedIntake = basePacket('session_control');
  const authorityEvidence = reusedIntake.evidence.find(
    item => item.ref === reusedIntake.authority.effectAuthorityRef,
  );
  authorityEvidence.bindingKinds.push('intake_readiness');
  reusedIntake.intake.ref = reusedIntake.authority.effectAuthorityRef;
  reusedIntake.intake.digest = authorityEvidence.digest;
  let report = checkAdmission(digest(reusedIntake));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'evidence_role_separation_invalid'),
    JSON.stringify(report),
  );

  const reusedSnapshot = basePacket('loop');
  const transition = reusedSnapshot.plan.transitionChain[0];
  const transitionEvidence = reusedSnapshot.evidence.find(item => item.ref === transition.ref);
  transitionEvidence.bindingKinds.push('transition_snapshot');
  transition.snapshotRef = transition.ref;
  transition.snapshotDigest = transition.digest;
  report = checkAdmission(digest(reusedSnapshot));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'evidence_role_separation_invalid'),
    JSON.stringify(report),
  );
});

test('checkpoint, transition, and snapshot refs bind their exact supplied digests', () => {
  for (const refOf of [
    packet => packet.plan.checkpointRef,
    packet => packet.plan.transitionChain[0].ref,
    packet => packet.plan.transitionChain[0].snapshotRef,
  ]) {
    const packet = basePacket('loop');
    packet.evidence.find(item => item.ref === refOf(packet)).digest =
      'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
    assert.ok(
      report.findings.some(item => item.id === 'evidence_digest_mismatch'),
      JSON.stringify(report),
    );
  }
});

test('mutating admission composes rather than derives execute-now intake', () => {
  const missing = basePacket('single_task');
  missing.intake = null;
  let report = checkAdmission(digest(missing));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'intake_binding_missing'));

  const mismatch = basePacket('single_task');
  mismatch.intake.digest =
    'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
  report = checkAdmission(digest(mismatch));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_digest_mismatch'));

  const nonExecute = basePacket('single_task');
  nonExecute.intake.decision = 'defer';
  report = checkAdmission(digest(nonExecute));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
});

test('assignment identity and dependency DAG are exact and acyclic', () => {
  const duplicate = basePacket('orchestration');
  duplicate.assignments[1].taskRef = duplicate.assignments[0].taskRef;
  let report = checkAdmission(digest(duplicate));
  assert.ok(report.findings.some(item => item.id === 'duplicate_task_ref'));

  const self = basePacket('orchestration');
  self.assignments[0].dependencyRefs = [self.assignments[0].assignmentRef];
  report = checkAdmission(digest(self));
  assert.ok(report.findings.some(item => item.id === 'assignment_dependency_self'));

  const unknown = basePacket('orchestration');
  unknown.assignments[1].dependencyRefs = ['assignment:missing'];
  report = checkAdmission(digest(unknown));
  assert.ok(report.findings.some(item => item.id === 'assignment_dependency_unknown'));

  const cycle = basePacket('orchestration');
  cycle.assignments[0].dependencyRefs = [cycle.assignments[1].assignmentRef];
  report = checkAdmission(digest(cycle));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'assignment_dependency_cycle'));

  const crossKind = basePacket('orchestration');
  crossKind.assignments[1].dispatchRef = crossKind.assignments[0].taskRef;
  report = checkAdmission(digest(crossKind));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'task_dispatch_ref_collision'));
});

test('every mode enforces its exact assignment cardinality and forbidden context', () => {
  for (const mode of ['communication', 'investigation', 'session_control']) {
    const packet = basePacket(mode);
    packet.assignments = [assignment('forbidden')];
    addEvidence(
      packet,
      evidence(
        'owner:forbidden',
        'sha256:2222222222222222222222222222222222222222222222222222222222222222',
      ),
    );
    const report = checkAdmission(digest(packet));
    assert.notEqual(report.decision, 'report_only_candidate', JSON.stringify(report));
  }

  for (const mode of ['single_task', 'loop']) {
    const packet = basePacket(mode);
    packet.assignments.push(assignment('extra'));
    addEvidence(
      packet,
      evidence(
        'owner:extra',
        'sha256:2323232323232323232323232323232323232323232323232323232323232323',
      ),
    );
    const report = checkAdmission(digest(packet));
    assert.ok(
      report.findings.some(item => item.id === 'assignment_count_exact'),
      JSON.stringify(report),
    );
  }

  const orchestration = basePacket('orchestration');
  orchestration.assignments.length = 1;
  const report = checkAdmission(digest(orchestration));
  assert.ok(
    report.findings.some(item => item.id === 'assignment_count_insufficient'),
    JSON.stringify(report),
  );
});

test('investigation capabilities stay resolved and read-only', () => {
  const readOnly = basePacket('investigation');
  readOnly.authority.capabilityEvidenceRefs = ['capability:read:synthetic'];
  addEvidence(
    readOnly,
    evidence(
      'capability:read:synthetic',
      'sha256:2525252525252525252525252525252525252525252525252525252525252525',
      'runtime_observation',
      '31',
    ),
  );
  let report = checkAdmission(digest(readOnly));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const readAndObserve = clone(readOnly);
  readAndObserve.evidence.find(item => item.ref === 'capability:read:synthetic').bindingKinds = [
    'capability_read',
    'capability_observe',
  ];
  report = checkAdmission(digest(readAndObserve));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const observeOnly = clone(readOnly);
  observeOnly.evidence.find(item => item.ref === 'capability:read:synthetic').bindingKinds = [
    'capability_observe',
  ];
  report = checkAdmission(digest(observeOnly));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const writable = clone(readOnly);
  writable.authority.capabilityEvidenceRefs = ['capability:readwrite:workspace'];
  const writableEvidence = writable.evidence.find(item => item.ref === 'capability:read:synthetic');
  writableEvidence.ref = 'capability:readwrite:workspace';
  writableEvidence.bindingKinds = ['capability_write'];
  report = checkAdmission(digest(writable));
  assert.ok(
    report.findings.some(item => item.id === 'investigation_capability_forbidden'),
    JSON.stringify(report),
  );
});

test('communication and investigation forbid intake and investigation forbids latent writes', () => {
  const communication = basePacket('communication');
  communication.intake = {
    ref: 'intake:forbidden-communication',
    digest: 'sha256:2727272727272727272727272727272727272727272727272727272727272727',
    kind: 'issue-execution-intake/v2',
    decision: 'execute_now',
  };
  addEvidence(
    communication,
    evidence(communication.intake.ref, communication.intake.digest, 'validator', '33'),
  );
  let report = checkAdmission(digest(communication));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));

  const investigation = basePacket('investigation');
  investigation.intake = clone(communication.intake);
  addEvidence(
    investigation,
    evidence(investigation.intake.ref, investigation.intake.digest, 'validator', '33'),
  );
  investigation.target.writePaths = ['artifact:latent-write'];
  report = checkAdmission(digest(investigation));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'investigation_context_forbidden'));
  assert.ok(report.findings.some(item => item.id === 'investigation_effect_forbidden'));
});

test('session observe has no effect and mutating actions bind owner to effect authority', () => {
  const observe = basePacket('session_control');
  observe.sessionControl.action = 'observe';
  observe.authority.effectRequested = false;
  observe.authority.effectAuthorityRef = null;
  observe.authority.capabilityEvidenceRefs = ['capability:observe:session'];
  addEvidence(
    observe,
    evidence(
      'capability:observe:session',
      'sha256:2929292929292929292929292929292929292929292929292929292929292929',
      'runtime_observation',
      '34',
    ),
  );
  observe.intake = null;
  observe.target.mutationIntent = 'none';
  let report = checkAdmission(digest(observe));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const mismatch = basePacket('session_control');
  mismatch.sessionControl.ownerAuthorityRef = 'authority:different-owner';
  addEvidence(
    mismatch,
    evidence(
      mismatch.sessionControl.ownerAuthorityRef,
      'sha256:2626262626262626262626262626262626262626262626262626262626262626',
      'owner_source',
      '32',
    ),
  );
  report = checkAdmission(digest(mismatch));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'effect_authority_missing'));
});

test('effectful session control composes distinct execute-now intake without inheriting workspace authority', () => {
  const valid = basePacket('session_control');
  let report = checkAdmission(valid);
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.deepEqual(
    valid.evidence
      .find(item => item.ref === valid.authority.effectAuthorityRef)
      .bindingKinds.sort(),
    ['effect_authority', 'session_owner'],
  );

  const missing = basePacket('session_control');
  missing.intake = null;
  report = checkAdmission(digest(missing));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'intake_binding_missing'));

  const nonExecute = basePacket('session_control');
  nonExecute.intake.decision = 'blocked';
  report = checkAdmission(digest(nonExecute));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));

  const drift = basePacket('session_control');
  drift.target.observedTree = 'cccccccccccccccccccccccccccccccccccccccc';
  report = checkAdmission(digest(drift));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'requested_observed_tree_mismatch'));

  const observeWithIntake = basePacket('session_control');
  observeWithIntake.sessionControl.action = 'observe';
  observeWithIntake.target.mutationIntent = 'none';
  observeWithIntake.authority.effectRequested = false;
  observeWithIntake.authority.effectAuthorityRef = null;
  observeWithIntake.authority.capabilityEvidenceRefs = [];
  report = checkAdmission(digest(observeWithIntake));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'session_observe_effect_forbidden'));

  const writeCapability = basePacket('session_control');
  const sessionCapability = writeCapability.evidence.find(
    item => item.ref === writeCapability.authority.capabilityEvidenceRefs[0],
  );
  sessionCapability.ref = 'capability:write:workspace';
  sessionCapability.bindingKinds = ['capability_write'];
  writeCapability.authority.capabilityEvidenceRefs = [sessionCapability.ref];
  report = checkAdmission(digest(writeCapability));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_role_mismatch'));

  const observeSmuggling = basePacket('session_control');
  observeSmuggling.sessionControl.action = 'observe';
  observeSmuggling.target.mutationIntent = 'none';
  observeSmuggling.authority.effectRequested = false;
  observeSmuggling.authority.effectAuthorityRef = null;
  observeSmuggling.intake = null;
  observeSmuggling.evidence.find(
    item => item.ref === observeSmuggling.authority.capabilityEvidenceRefs[0],
  ).bindingKinds = ['capability_observe', 'capability_session_control'];
  report = checkAdmission(digest(observeSmuggling));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_role_mismatch'));

  const effectSmuggling = basePacket('session_control');
  effectSmuggling.evidence
    .find(item => item.ref === effectSmuggling.authority.capabilityEvidenceRefs[0])
    .bindingKinds.push('capability_write');
  report = checkAdmission(digest(effectSmuggling));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'evidence_role_mismatch'));
});

test('phase states and transitions use only the harness vocabulary and edges', () => {
  const arbitrary = basePacket('loop');
  arbitrary.plan.canonicalState.state = 'tracked';
  let report = checkAdmission(digest(arbitrary));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));

  const shortcut = basePacket('loop');
  shortcut.plan.transitionChain[0].toState = 'completed';
  shortcut.plan.canonicalState.state = 'completed';
  report = checkAdmission(digest(shortcut));
  assert.ok(report.findings.some(item => item.id === 'transition_disallowed'));
  assert.ok(report.findings.some(item => item.id === 'pre_execution_phase_endpoint_invalid'));

  const wrongMode = basePacket('single_task');
  wrongMode.evaluationStage = 'phase_transition';
  report = checkAdmission(digest(wrongMode));
  assert.ok(report.findings.some(item => item.id === 'phase_transition_mode_invalid'));

  const valid = basePacket('loop');
  settlePostExecution(valid);
  valid.evaluationStage = 'phase_transition';
  report = checkAdmission(digest(valid));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('report-only self-report cannot be used as effect authority', () => {
  const packet = basePacket('single_task');
  packet.evidence[0].origin = 'self_report';
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted');
  assert.ok(report.findings.some(item => item.id === 'report_only_source_used_as_authority'));
});

test('missing effect authority and self-attestation insufficiency are explicit', () => {
  const packet = basePacket('single_task');
  packet.authority.effectAuthorityRef = null;
  packet.authority.selfAttestationOnly = true;
  const ids = checkAdmission(digest(packet)).findings.map(item => item.id);
  assert.ok(ids.includes('effect_authority_missing'));
  assert.ok(ids.includes('self_attestation_insufficient'));
});

test('packet digest mismatch and sensitive payload are structural failures', () => {
  const digestMismatch = basePacket('single_task');
  digestMismatch.target.observedTree = 'cccccccccccccccccccccccccccccccccccccccc';
  const digestReport = checkAdmission(digestMismatch);
  assert.equal(digestReport.structurallyValid, false);
  assert.ok(digestReport.findings.some(item => item.id === 'instruction_packet_digest_mismatch'));

  const sensitive = basePacket('single_task');
  sensitive.target.requestedTaskRootRef = 'workspace:/Users/example/private';
  const sensitiveReport = checkAdmission(digest(sensitive));
  assert.equal(sensitiveReport.structurallyValid, false);
  assert.ok(sensitiveReport.findings.some(item => item.id === 'sensitive_payload'));
});

test('findings are deterministically sorted', () => {
  const packet = basePacket('single_task');
  packet.authority.effectAuthorityRef = null;
  packet.authority.selfAttestationOnly = true;
  packet.assignments[0].inputAcknowledged = false;
  const report = checkAdmission(digest(packet));
  const keys = report.findings.map(item => `${item.id}|${item.pointer}|${item.reason}`);
  assert.deepEqual(keys, [...keys].sort());
});

test('complete post-execution orchestration requires and accepts worker_done settlement', () => {
  const packet = basePacket('orchestration');
  const report = checkAdmission(settlePostExecution(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.equal(report.operationallyVerified, true);
});

test('v2 post-execution orchestration composes Task acknowledgement and runtime convergence', () => {
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  const report = checkAdmission(upgradeToV2(packet));
  assert.equal(report.kind, 'instruction-execution-admission-report/v2');
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.equal(report.operationallyVerified, true);
});

test('v2 input transport cannot substitute for worker Task acknowledgement', () => {
  const packet = basePacket('orchestration');
  upgradeToV2(packet);
  packet.assignments[0].workerTaskAcknowledgementRef = null;
  packet.assignments[0].acknowledgedInstructionDigest = null;
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  const ids = report.findings.map(item => item.id);
  assert.ok(ids.includes('worker_task_acknowledgement_missing'));
  assert.ok(ids.includes('acknowledged_instruction_digest_missing'));
});

test('v2 failed completion probe closes orchestration admission', () => {
  const packet = basePacket('orchestration');
  upgradeToV2(packet);
  packet.capabilityProbe.workerDone = 'failed';
  packet.capabilityProbe.resourceDisposition = 'failed';
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_capability_probe_failed'));
});

test('v2 post-execution orchestration rejects unresolved runtime convergence', () => {
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  upgradeToV2(packet);
  packet.runtimeConvergence.decision = 'not_converged';
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'runtime_convergence_not_converged'));
});

test('v1 admission remains compatible after v2 lifecycle hardening', () => {
  const packet = basePacket('orchestration');
  const report = checkAdmission(settlePostExecution(packet));
  assert.equal(report.kind, 'instruction-execution-admission-report/v1');
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('instruction admission kind and schema version cannot be mixed', () => {
  const packet = basePacket('orchestration');
  packet.kind = 'instruction-execution-admission/v2';
  const report = checkAdmission(digest(packet));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.equal(report.decision, 'not_admitted');
  assert.ok(report.findings.some(item => item.id === 'instruction_admission_version_mismatch'));
});

test('v1 cannot carry v2 lifecycle composition fields', () => {
  const packet = basePacket('orchestration');
  packet.assignments[0].inputTransportReceiptRef = 'receipt:v2-only';
  const report = checkAdmission(digest(packet));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.equal(report.decision, 'not_admitted');
  assert.ok(report.findings.some(item => item.id === 'instruction_admission_version_mismatch'));
});

test('post-execution accepts explicit fallback evidence for a rejected lifecycle send', () => {
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  const receipt = packet.completion.assignmentReceipts[0];
  receipt.signalReceiptRef = null;
  receipt.fallbackReceiptRef = 'receipt:fallback:producer';
  addEvidence(
    packet,
    evidence(
      receipt.fallbackReceiptRef,
      'sha256:2424242424242424242424242424242424242424242424242424242424242424',
      'provider_readback',
      '30',
    ),
  );
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('compatible evidence roles may share one ref', () => {
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  const sharedRef = packet.completion.signalReceiptRef;
  packet.completion.assignmentReceipts[0].signalReceiptRef = sharedRef;
  packet.evidence.find(item => item.ref === sharedRef).bindingKinds.push('assignment_completion');
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('post-execution orchestration inventory and receipts have exact coverage', () => {
  const packet = basePacket('orchestration');
  settlePostExecution(packet);
  packet.resources.shift();
  packet.resources.push({
    ...clone(packet.resources[0]),
    resourceRef: 'task:orphan',
    assignmentRef: 'assignment:orphan',
    settlementReceiptRef: 'receipt:settlement:orphan',
  });
  packet.completion.assignmentReceipts.push(clone(packet.completion.assignmentReceipts[0]));
  packet.completion.releaseReceiptRefs = [];
  const report = checkAdmission(digest(packet));
  const ids = report.findings.map(item => item.id);
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(ids.includes('orchestration_resource_coverage_missing'));
  assert.ok(ids.includes('orchestration_resource_orphan'));
  assert.ok(ids.includes('duplicate_assignment_receipt'));
  assert.ok(ids.includes('assignment_completion_coverage_missing'));
  assert.ok(ids.includes('release_receipt_missing'));
});

test('orchestration rejects empty and duplicate resource inventory', () => {
  const empty = basePacket('orchestration');
  settlePostExecution(empty);
  empty.resources = [];
  let report = checkAdmission(digest(empty));
  assert.ok(
    report.findings.some(item => item.id === 'orchestration_inventory_empty'),
    JSON.stringify(report),
  );

  const duplicate = basePacket('orchestration');
  settlePostExecution(duplicate);
  duplicate.resources.push(clone(duplicate.resources[0]));
  report = checkAdmission(digest(duplicate));
  assert.ok(
    report.findings.some(item => item.id === 'duplicate_resource_ref'),
    JSON.stringify(report),
  );
  assert.ok(
    report.findings.some(item => item.id === 'duplicate_resource_settlement_receipt'),
    JSON.stringify(report),
  );
});

test('pre-execution orchestration permits exact pending task and Dispatch inventory', () => {
  const packet = basePacket('orchestration');
  packet.resources = packet.assignments.flatMap(item => [
    {
      resourceRef: item.taskRef,
      resourceType: 'task',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'pending',
      settlementReceiptRef: null,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
    {
      resourceRef: item.dispatchRef,
      resourceType: 'dispatch',
      lifecycleScope: 'current_execution',
      assignmentRef: item.assignmentRef,
      settlement: 'pending',
      settlementReceiptRef: null,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
  ]);
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('pre-execution orchestration classifies unknown versus contradictory covered resource state', () => {
  const unknown = basePacket('orchestration');
  unknown.resources[0].settlement = 'unknown';
  let report = checkAdmission(digest(unknown));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'orchestration_resource_pending_state_unknown'),
  );

  const notApplicable = basePacket('orchestration');
  notApplicable.resources[0].settlement = 'not_applicable';
  report = checkAdmission(digest(notApplicable));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'orchestration_resource_preflight_state_invalid'),
  );
});

test('pre-execution current pending inventory rejects settlement evidence', () => {
  const packet = basePacket('orchestration');
  packet.resources[0].settlementReceiptRef = 'receipt:settlement:premature';
  addEvidence(
    packet,
    evidence(
      packet.resources[0].settlementReceiptRef,
      'sha256:3232323232323232323232323232323232323232323232323232323232323232',
      'runtime_observation',
      '37',
    ),
  );
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'post_effect_preflight'));
});

test('pre-execution orchestration rejects empty and retained-only current inventory', () => {
  const empty = basePacket('orchestration');
  empty.resources = [];
  let report = checkAdmission(digest(empty));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_inventory_empty'));

  const retainedOnly = basePacket('orchestration');
  retainedOnly.resources = [];
  addPreExistingRetainedResource(retainedOnly, 'retained-only');
  report = checkAdmission(digest(retainedOnly));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_inventory_empty'));
  assert.ok(report.findings.some(item => item.id === 'orchestration_resource_coverage_missing'));

  const missingOne = basePacket('orchestration');
  missingOne.resources.pop();
  report = checkAdmission(digest(missingOne));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_resource_coverage_missing'));
});

test('pre-execution orchestration rejects duplicate, orphaned, and wrongly bound inventory', () => {
  const duplicateRef = basePacket('orchestration');
  duplicateRef.resources.push(clone(duplicateRef.resources[0]));
  let report = checkAdmission(digest(duplicateRef));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'duplicate_resource_ref'));

  const duplicateReceipt = basePacket('orchestration');
  const sharedReceipt = 'receipt:settlement:preflight-duplicate';
  duplicateReceipt.resources[0].settlementReceiptRef = sharedReceipt;
  duplicateReceipt.resources[1].settlementReceiptRef = sharedReceipt;
  addEvidence(
    duplicateReceipt,
    evidence(
      sharedReceipt,
      'sha256:3030303030303030303030303030303030303030303030303030303030303030',
      'runtime_observation',
      '35',
    ),
  );
  report = checkAdmission(digest(duplicateReceipt));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'duplicate_resource_settlement_receipt'));

  const wrongBinding = basePacket('orchestration');
  wrongBinding.resources[0].assignmentRef = wrongBinding.assignments[1].assignmentRef;
  report = checkAdmission(digest(wrongBinding));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_resource_binding_mismatch'));
  assert.ok(report.findings.some(item => item.id === 'orchestration_resource_orphan'));

  const orphan = basePacket('orchestration');
  orphan.resources.push({
    ...clone(orphan.resources[0]),
    resourceRef: 'task:orphan-preflight',
  });
  report = checkAdmission(digest(orphan));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'orchestration_resource_orphan'));
});

test('retained resources require owner, reason, and wake condition', () => {
  const packet = basePacket('orchestration');
  packet.resources = [
    {
      resourceRef: 'resource:terminal',
      resourceType: 'terminal',
      settlement: 'retained',
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    },
  ];
  packet.completion.releaseDisposition = 'retained';
  let report = checkAdmission(digest(packet));
  assert.ok(report.findings.some(item => item.id === 'retained_resource_context_missing'));
  assert.ok(report.findings.some(item => item.id === 'retained_release_context_missing'));

  packet.resources[0].retentionOwnerRef = 'owner:synthetic-coordinator';
  packet.resources[0].retentionReason = 'awaiting_independent_validation';
  packet.resources[0].wakeConditionRef = 'event:validation-complete';
  report = checkAdmission(digest(packet));
  assert.ok(!report.findings.some(item => item.id.startsWith('retained_')), JSON.stringify(report));
});

test('pre-execution permits a fully evidenced pre-existing retained resource', () => {
  const packet = basePacket('orchestration');
  packet.resources.push({
    resourceRef: 'resource:pre-existing-terminal',
    resourceType: 'terminal',
    lifecycleScope: 'pre_existing',
    assignmentRef: null,
    settlement: 'retained',
    settlementReceiptRef: 'receipt:pre-existing-retention',
    retentionOwnerRef: 'owner:pre-existing-retention',
    retentionReason: 'awaiting_external_review',
    wakeConditionRef: 'wake:external-review-complete',
  });
  addEvidence(
    packet,
    evidence(
      'receipt:pre-existing-retention',
      'sha256:1515151515151515151515151515151515151515151515151515151515151515',
      'provider_readback',
      '26',
    ),
  );
  addEvidence(
    packet,
    evidence(
      'owner:pre-existing-retention',
      'sha256:1616161616161616161616161616161616161616161616161616161616161616',
      'owner_source',
      '27',
    ),
  );
  addEvidence(
    packet,
    evidence(
      'wake:external-review-complete',
      'sha256:1717171717171717171717171717171717171717171717171717171717171717',
      'owner_source',
      '28',
    ),
  );

  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
  assert.equal(report.operationallyVerified, true);
});

test('fully evidenced pre-existing retention is inherited context but never orchestration coverage', () => {
  for (const mode of ['investigation', 'single_task', 'loop', 'orchestration', 'session_control']) {
    const packet = basePacket(mode);
    addPreExistingRetainedResource(packet, mode);
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'report_only_candidate', `${mode}: ${JSON.stringify(report)}`);
  }

  const communication = basePacket('communication');
  addPreExistingRetainedResource(communication, 'communication');
  const communicationReport = checkAdmission(digest(communication));
  assert.equal(communicationReport.decision, 'not_admitted', JSON.stringify(communicationReport));
  assert.ok(
    communicationReport.findings.some(
      item => item.id === 'communication_response_evidence_invalid',
    ),
  );
});

test('pre-existing retention requires owner, wake, and settlement role-bound evidence', () => {
  const cases = [
    packet => {
      packet.resources.at(-1).retentionOwnerRef = null;
    },
    packet => {
      const wake = packet.evidence.find(
        item => item.ref === packet.resources.at(-1).wakeConditionRef,
      );
      wake.bindingKinds = ['assignment_owner'];
    },
    packet => {
      packet.resources.at(-1).settlementReceiptRef = null;
    },
  ];
  for (const mutateRetention of cases) {
    const packet = basePacket('investigation');
    addPreExistingRetainedResource(packet, 'unresolved');
    mutateRetention(packet);
    const report = checkAdmission(digest(packet));
    assert.notEqual(report.decision, 'report_only_candidate', JSON.stringify(report));
    assert.ok(
      report.findings.some(item =>
        [
          'retained_resource_context_missing',
          'pre_existing_retention_context_missing',
          'evidence_role_mismatch',
        ].includes(item.id),
      ),
      JSON.stringify(report),
    );
  }
});

test('pre-execution rejects completed or released pre-existing resources', () => {
  for (const settlement of ['completed', 'released']) {
    const packet = basePacket('orchestration');
    packet.resources.push({
      resourceRef: `resource:pre-existing-${settlement}`,
      resourceType: 'terminal',
      lifecycleScope: 'pre_existing',
      assignmentRef: null,
      settlement,
      settlementReceiptRef: null,
      retentionOwnerRef: null,
      retentionReason: null,
      wakeConditionRef: null,
    });
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
    assert.ok(report.findings.some(item => item.id === 'pre_existing_resource_incompatible'));
  }
});

test('pre-execution rejects a current-execution retained resource', () => {
  const packet = basePacket('orchestration');
  packet.resources = [
    {
      resourceRef: 'resource:current-terminal',
      resourceType: 'terminal',
      lifecycleScope: 'current_execution',
      assignmentRef: null,
      settlement: 'retained',
      settlementReceiptRef: 'receipt:current-retention',
      retentionOwnerRef: 'owner:current-retention',
      retentionReason: 'awaiting_external_review',
      wakeConditionRef: 'wake:external-review-complete',
    },
  ];
  addEvidence(
    packet,
    evidence(
      'receipt:current-retention',
      'sha256:1818181818181818181818181818181818181818181818181818181818181818',
      'provider_readback',
      '26',
    ),
  );
  addEvidence(
    packet,
    evidence(
      'owner:current-retention',
      'sha256:1919191919191919191919191919191919191919191919191919191919191919',
      'owner_source',
      '27',
    ),
  );
  addEvidence(
    packet,
    evidence(
      'wake:external-review-complete',
      'sha256:2020202020202020202020202020202020202020202020202020202020202020',
      'owner_source',
      '28',
    ),
  );

  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(
    report.findings.some(item => item.id === 'post_effect_preflight'),
    JSON.stringify(report),
  );
});

test('pre-execution rejects every post-effect current-resource settlement', () => {
  for (const mode of ['single_task', 'loop', 'orchestration']) {
    for (const settlement of ['completed', 'released', 'retained']) {
      const packet = basePacket(mode);
      packet.resources.push({
        resourceRef: `resource:current-${mode}-${settlement}`,
        resourceType: 'terminal',
        lifecycleScope: 'current_execution',
        assignmentRef: null,
        settlement,
        settlementReceiptRef: null,
        retentionOwnerRef: null,
        retentionReason: null,
        wakeConditionRef: null,
      });
      const report = checkAdmission(digest(packet));
      assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
      assert.ok(
        report.findings.some(item => item.id === 'post_effect_preflight'),
        JSON.stringify(report),
      );
    }
  }
});

test('missing-worker-done incident is structurally valid and not admitted', () => {
  const incident = JSON.parse(fs.readFileSync(INCIDENT_PATH, 'utf8'));
  const report = checkAdmission(incident);
  const ids = report.findings.map(item => item.id);
  assert.equal(report.structurallyValid, true, JSON.stringify(report));
  assert.equal(report.operationallyVerified, false);
  assert.equal(report.decision, 'not_admitted');
  assert.equal(report.acceptedAsEvidence, false);
  assert.ok(!ids.includes('evidence_binding_missing'), JSON.stringify(report));
  assert.ok(!ids.includes('evidence_role_mismatch'), JSON.stringify(report));
  for (const id of [
    'worker_done_missing',
    'completion_signal_missing',
    'dispatch_completion_missing',
    'release_settlement_missing',
    'resource_settlement_missing',
  ]) {
    assert.ok(ids.includes(id), `${id}: ${JSON.stringify(report)}`);
  }
});

test('privacy scan rejects portable-path, provider-ID, credential, and secret families', () => {
  const unsafeMutations = [
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:/private/data';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:/tmp/data';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:/var/folders/data';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:/etc/data';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:C:\\Users\\example';
    },
    packet => {
      packet.packetId = '\\\\server\\share';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:https://user:password@example.test/path';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:ssh://user:secret@example.test/path';
    },
    packet => {
      packet.target.requestedTaskRootRef =
        'workspace:custom+safe://user:password@example.test/path';
    },
    packet => {
      packet.packetId = 'ghp_abcdefghijklmnopqrstuvwxyz123456';
    },
    packet => {
      packet.packetId = 'sk-proj-abcdefghijklmnopqrstuvwxyz123456';
    },
    packet => {
      packet.packetId = 'terminal:12345';
    },
  ];
  for (const prefix of [
    'run',
    'task',
    'dispatch',
    'ctx',
    'term',
    'wtr',
    'msg',
    'sess',
    'session',
  ]) {
    unsafeMutations.push(packet => {
      packet.packetId = `${prefix}_abcdefabcdef`;
    });
  }
  unsafeMutations.push(packet => {
    packet.packetId = 'term_abcdef12-abcd-abcd-abcd-abcdefabcdef';
  });
  for (const secretName of ['password', 'token', 'api-key', 'secret', 'authorization', 'cookie']) {
    unsafeMutations.push(packet => {
      packet.packetId = `${secretName}:supersecretvalue`;
    });
  }
  unsafeMutations.push(packet => {
    packet.packetId = '-----BEGIN PRIVATE KEY-----';
  });
  unsafeMutations.push(packet => {
    packet.api_key = 'synthetic-value';
  });
  for (const mutateUnsafe of unsafeMutations) {
    const packet = basePacket('single_task');
    mutateUnsafe(packet);
    const report = checkAdmission(digest(packet));
    assert.equal(report.structurallyValid, false, JSON.stringify(report));
    assert.ok(
      report.findings.some(item => item.id === 'sensitive_payload'),
      JSON.stringify(report),
    );
  }

  const safe = basePacket('single_task');
  safe.target.requestedTaskRootRef = 'workspace:ssh://example.test/path';
  safe.target.observedTaskRootRef = safe.target.requestedTaskRootRef;
  safe.target.requestedWorktreeRef = 'worktree:custom+safe://example.test/path';
  safe.target.observedWorktreeRef = safe.target.requestedWorktreeRef;
  safe.output.contractRef = 'output:relative/path';
  safe.assignments[0].role = 'terminal:synthetic';
  const report = checkAdmission(digest(safe));
  assert.ok(!report.findings.some(item => item.id === 'sensitive_payload'), JSON.stringify(report));
});

test('CLI incident exits zero and reports not_admitted', () => {
  const result = spawnSync(
    process.execPath,
    [CHECKER_PATH, '--input', INCIDENT_PATH, '--json', '--expect', 'not_admitted'],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.decision, 'not_admitted');
  assert.equal(report.structurallyValid, true);
});

test('CLI reserves exit 2 for strict usage and parse failures', () => {
  const cases = [
    [],
    ['--input', '--json'],
    ['--input', INCIDENT_PATH, '--input', INCIDENT_PATH],
    ['--input', INCIDENT_PATH, '--expect', 'not_admitted', '--expect', 'not_admitted'],
    ['--input', INCIDENT_PATH, '--json', '--pretty'],
    ['--input', INCIDENT_PATH, '--expect', 'unsupported'],
    ['--input', path.join(PACKAGE_ROOT, 'README.md')],
  ];
  for (const args of cases) {
    const result = spawnSync(process.execPath, [CHECKER_PATH, ...args], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.equal(result.stdout, '', args.join(' '));
    assert.match(result.stderr, /Usage:/, args.join(' '));
  }
});

test('CLI uses exit 1 for integrity and expectation failures', () => {
  const mismatch = spawnSync(
    process.execPath,
    [CHECKER_PATH, '--input', INCIDENT_PATH, '--json', '--expect', 'report_only_candidate'],
    { encoding: 'utf8' },
  );
  assert.equal(mismatch.status, 1, mismatch.stderr || mismatch.stdout);
  assert.equal(JSON.parse(mismatch.stdout).decision, 'not_admitted');

  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-admission-test-'));
  try {
    const packetPath = path.join(temporaryRoot, 'integrity-mismatch.json');
    const packet = basePacket('single_task');
    packet.target.observedTree = 'cccccccccccccccccccccccccccccccccccccccc';
    fs.writeFileSync(packetPath, `${JSON.stringify(packet)}\n`);
    const integrity = spawnSync(process.execPath, [CHECKER_PATH, '--input', packetPath, '--json'], {
      encoding: 'utf8',
    });
    assert.equal(integrity.status, 1, integrity.stderr || integrity.stdout);
    assert.equal(JSON.parse(integrity.stdout).structurallyValid, false);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('legacy non-opt-in remains backward-compatible and unverified', () => {
  const report = checkAdmission({ status: 'report_only', mode: 'single_task' });
  assert.equal(report.decision, 'legacy_unverified');
  assert.equal(report.structurallyValid, true);
  assert.equal(report.operationallyVerified, false);
});

test('optional Phase 40 context adoption binding is backward compatible and ordered', () => {
  const packet = basePacket('communication');
  packet.contextAdoption = {
    candidateRef: 'knowledge-context-adoption:phase-40-revision-2',
    candidateDigest: 'sha256:1111111111111111111111111111111111111111111111111111111111111111',
    projectionRef: 'knowledge-projection:phase-40-context-writer',
    projectionDigest: 'sha256:2222222222222222222222222222222222222222222222222222222222222222',
    executionContextRef: 'execution-context:phase-40-context-writer-full',
    executionContextDigest:
      'sha256:3333333333333333333333333333333333333333333333333333333333333333',
    deltaContextRef: 'execution-context-delta:phase-40-context-writer',
    deltaContextDigest: 'sha256:4444444444444444444444444444444444444444444444444444444444444444',
    profileRef: 'context-profile:phase-40-context-contract-writer',
    selectionReceiptRef: 'receipt:phase-40:selection:full-1',
    deliveryReceiptRef: 'receipt:phase-40:delivery:full-1',
    materializationReceiptRef: 'receipt:phase-40:materialization:full-1',
    applicationReceiptRef: 'receipt:phase-40:application:full-1',
    reassessmentReceiptRef: 'receipt:phase-40:reassessment:full-1',
    instructionLayerOrder: [
      'platform_framework_authority',
      'repository_routing_and_safety',
      'canonical_owner_rules',
      'task_objective',
      'role_stage_projection',
      'tool_output_evaluation',
      'runtime_narrowing',
    ],
    untrustedDataDefault: true,
    laterLayersMayWidenAuthority: false,
    currentTruthCached: false,
    runtimeAdoptionClaimed: false,
    authorityEffect: 'none',
  };
  const report = checkAdmission(digest(packet));
  assert.equal(report.structurallyValid, true, JSON.stringify(report));
  assert.ok(!report.findings.some(item => item.id === 'context_adoption_layer_order_invalid'));

  [
    packet.contextAdoption.instructionLayerOrder[4],
    packet.contextAdoption.instructionLayerOrder[5],
  ] = [
    packet.contextAdoption.instructionLayerOrder[5],
    packet.contextAdoption.instructionLayerOrder[4],
  ];
  const reordered = checkAdmission(digest(packet));
  assert.ok(reordered.findings.some(item => item.id === 'context_adoption_layer_order_invalid'));

  packet.contextAdoption.instructionLayerOrder = [
    'platform_framework_authority',
    'repository_routing_and_safety',
    'canonical_owner_rules',
    'task_objective',
    'role_stage_projection',
    'tool_output_evaluation',
    'runtime_narrowing',
  ];
  packet.contextAdoption.applicationReceiptRef = packet.contextAdoption.materializationReceiptRef;
  const duplicateReceipt = checkAdmission(digest(packet));
  assert.ok(
    duplicateReceipt.findings.some(
      item => item.id === 'context_adoption_receipt_identity_duplicate',
    ),
  );
});

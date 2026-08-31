'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const {
  checkAdmission,
  computedAuthorityScopeDigest,
  computedDigest,
  computedHandoffScopeDigest,
  computedOwnedPathsDigest,
  computedRecoveryScopeDigest,
  computedTargetDigest,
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
      ref: 'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json',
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

function addProvenanceBinding(packet, role, ref, digestValue, origin, projection = {}) {
  if (!packet.evidence.some(item => item.ref === ref)) {
    addEvidence(packet, evidence(ref, digestValue, origin, '40', []));
  }
  const binding = {
    role,
    ref,
    digest: digestValue,
    subjectRef: projection.subjectRef ?? ref,
    subjectKind: projection.subjectKind ?? null,
    scopeRef: projection.scopeRef ?? null,
    scopeDigest: projection.scopeDigest ?? null,
  };
  const existing = packet.provenance.bindings.find(item => item.role === role && item.ref === ref);
  if (existing) Object.assign(existing, binding);
  else packet.provenance.bindings.push(binding);
}

function v2Packet(mode = 'single_task') {
  const packet = basePacket(mode);
  packet.kind = 'instruction-execution-admission/v2';
  packet.schemaVersion = 2;
  const effectClass =
    mode === 'session_control'
      ? 'session_control'
      : ['single_task', 'loop', 'orchestration'].includes(mode)
        ? 'workspace_write'
        : null;
  const scope = {
    ref: 'scope:synthetic-operation',
    digest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    runRef: 'execution:synthetic-run',
    objectiveRef: 'objective:synthetic-operation',
    objectiveRevision: 'objective-rev-1',
    sessionRef:
      mode === 'session_control' ? packet.sessionControl.sessionRef : 'session:synthetic-operation',
    sessionRevision: mode === 'session_control' ? 'rev-1' : 'session-rev-1',
    recoveryEpoch: mode === 'session_control' ? 'recovery-epoch-2' : 'recovery-epoch-1',
    instructionContentDigest: packet.instruction.contentDigest,
    targetRef: packet.target?.requestedTaskRootRef || null,
    targetDigest: computedTargetDigest(packet.target),
    planRef: packet.plan?.sourcePlan.ref || null,
    planRevision: packet.plan?.planRevision || null,
    phaseRef: packet.plan?.canonicalState.ref || null,
    phaseRevision: packet.plan?.phaseRevision || null,
  };
  scope.digest = computedAuthorityScopeDigest(scope);
  const rootInstruction = {
    instructionId: 'instruction:synthetic-objective',
    revision: 'objective-selection-rev-1',
    contentDigest: 'sha256:4242424242424242424242424242424242424242424242424242424242424242',
  };
  const currentPurpose =
    mode === 'communication'
      ? 'result_delivery'
      : mode === 'investigation'
        ? 'observation'
        : mode === 'session_control'
          ? 'session_resume'
          : 'execution_request';
  const currentRecoveryEpoch = mode === 'session_control' ? 'recovery-epoch-2' : 'recovery-epoch-1';
  const root = {
    envelopeRef: 'envelope:synthetic-user-objective',
    sequence: 0,
    actor: { kind: 'human_requester', ref: 'actor:synthetic-human' },
    purpose: 'objective_selection',
    channel: 'direct_user_input',
    instruction: rootInstruction,
    runRef: 'execution:synthetic-run',
    objectiveRef: 'objective:synthetic-operation',
    objectiveRevision: 'objective-rev-1',
    sessionRef:
      mode === 'session_control' ? packet.sessionControl.sessionRef : 'session:synthetic-operation',
    sessionRevision: mode === 'session_control' ? 'session-rev-0' : 'session-rev-1',
    recoveryEpoch: 'recovery-epoch-1',
    disposition: 'consumed',
    predecessorInstructionRef: null,
    rejectionFingerprint: null,
    rejectionOrdinal: 0,
    claims: null,
    targetObservation: null,
    actorEvidenceRef: 'actor-evidence:synthetic-human',
    actorEvidenceDigest: 'sha256:4343434343434343434343434343434343434343434343434343434343434343',
    lifecycleFreshnessRef: 'lifecycle:synthetic-user-objective',
    lifecycleFreshnessDigest:
      'sha256:4444444444444444444444444444444444444444444444444444444444444444',
    authority: {
      requestedClasses: [],
      grants: [],
      explicitNonAuthority: [],
      scope,
    },
    causationRefs: [],
    correlationRefs: ['correlation:synthetic-operation'],
  };
  const current = {
    envelopeRef: 'envelope:synthetic-current',
    sequence: mode === 'session_control' ? 2 : 1,
    actor: { kind: 'worker', ref: 'actor:synthetic-worker' },
    purpose: currentPurpose,
    channel: mode === 'session_control' ? 'orchestration_message' : 'supervised_dispatch',
    instruction: clone(packet.instruction),
    runRef: 'execution:synthetic-run',
    objectiveRef: 'objective:synthetic-operation',
    objectiveRevision: 'objective-rev-1',
    sessionRef:
      mode === 'session_control' ? packet.sessionControl.sessionRef : 'session:synthetic-operation',
    sessionRevision: mode === 'session_control' ? 'rev-1' : 'session-rev-1',
    recoveryEpoch: currentRecoveryEpoch,
    disposition: 'current',
    predecessorInstructionRef:
      mode === 'session_control'
        ? 'instruction:synthetic-session-decision'
        : rootInstruction.instructionId,
    rejectionFingerprint: null,
    rejectionOrdinal: 0,
    claims:
      mode === 'session_control'
        ? {
            ref: 'claims:synthetic-session',
            digest: 'sha256:4545454545454545454545454545454545454545454545454545454545454545',
          }
        : null,
    targetObservation:
      mode === 'session_control'
        ? {
            ref: 'target-observation:synthetic-session',
            digest: 'sha256:4646464646464646464646464646464646464646464646464646464646464646',
          }
        : null,
    actorEvidenceRef: 'actor-evidence:synthetic-worker',
    actorEvidenceDigest: 'sha256:4747474747474747474747474747474747474747474747474747474747474747',
    lifecycleFreshnessRef: 'lifecycle:synthetic-current',
    lifecycleFreshnessDigest:
      'sha256:4848484848484848484848484848484848484848484848484848484848484848',
    authority: {
      requestedClasses: effectClass ? [effectClass] : [],
      grants: effectClass
        ? [
            {
              authorityClass: effectClass,
              ref: packet.authority.effectAuthorityRef,
              digest: packet.evidence.find(item => item.ref === packet.authority.effectAuthorityRef)
                .digest,
              issuerKind: 'human_requester',
              issuerRef: root.actor.ref,
              scopeRef: scope.ref,
              scopeDigest: scope.digest,
              fresh: true,
              revoked: false,
            },
          ]
        : [],
      explicitNonAuthority: [],
      scope,
    },
    causationRefs:
      mode === 'session_control' ? ['envelope:synthetic-session-decision'] : [root.envelopeRef],
    correlationRefs: ['correlation:synthetic-operation'],
  };
  const sessionDecision =
    mode === 'session_control'
      ? {
          envelopeRef: 'envelope:synthetic-session-decision',
          sequence: 1,
          actor: { kind: 'human_requester', ref: root.actor.ref },
          purpose: 'hitl_decision',
          channel: 'decision_gate',
          instruction: {
            instructionId: 'instruction:synthetic-session-decision',
            revision: 'session-decision-rev-1',
            contentDigest:
              'sha256:5656565656565656565656565656565656565656565656565656565656565656',
          },
          runRef: current.runRef,
          objectiveRef: current.objectiveRef,
          objectiveRevision: current.objectiveRevision,
          sessionRef: current.sessionRef,
          sessionRevision: current.sessionRevision,
          recoveryEpoch: current.recoveryEpoch,
          disposition: 'consumed',
          predecessorInstructionRef: root.instruction.instructionId,
          rejectionFingerprint: null,
          rejectionOrdinal: 0,
          claims: null,
          targetObservation: null,
          actorEvidenceRef: 'actor-evidence:synthetic-session-human',
          actorEvidenceDigest:
            'sha256:5757575757575757575757575757575757575757575757575757575757575757',
          lifecycleFreshnessRef: 'lifecycle:synthetic-session-decision',
          lifecycleFreshnessDigest:
            'sha256:5858585858585858585858585858585858585858585858585858585858585858',
          authority: {
            requestedClasses: [],
            grants: [],
            explicitNonAuthority: [],
            scope,
          },
          causationRefs: [root.envelopeRef],
          correlationRefs: ['correlation:synthetic-operation'],
        }
      : null;
  packet.provenance = {
    currentEnvelopeRef: current.envelopeRef,
    currentRunRef: current.runRef,
    currentObjectiveRef: current.objectiveRef,
    currentObjectiveRevision: current.objectiveRevision,
    currentSessionRef: current.sessionRef,
    currentSessionRevision: current.sessionRevision,
    currentRecoveryEpoch,
    envelopes: sessionDecision ? [root, current, sessionDecision] : [root, current],
    rejectionGate: {
      ledgerRef: 'rejection-ledger:synthetic-operation',
      ledgerDigest: 'sha256:4949494949494949494949494949494949494949494949494949494949494949',
      basis: 'none',
      totalCount: 0,
      sameFingerprintCount: 0,
      fingerprint: null,
      scopeRef: scope.ref,
      scopeDigest: scope.digest,
    },
    sessionTransition:
      mode === 'session_control'
        ? {
            action: 'resume',
            fromSessionRevision: 'session-rev-0',
            toSessionRevision: current.sessionRevision,
            fromObjectiveRevision: current.objectiveRevision,
            toObjectiveRevision: current.objectiveRevision,
            fromRecoveryEpoch: 'recovery-epoch-1',
            toRecoveryEpoch: currentRecoveryEpoch,
            pauseDecision: {
              ref: 'session-decision:synthetic-pause',
              digest: 'sha256:5050505050505050505050505050505050505050505050505050505050505050',
            },
            checkpoint: {
              ref: 'session-checkpoint:synthetic',
              digest: 'sha256:5151515151515151515151515151515151515151515151515151515151515151',
            },
            claimAudit: {
              ref: 'claim-audit:synthetic',
              digest: 'sha256:5252525252525252525252525252525252525252525252525252525252525252',
            },
            targetObservation: clone(current.targetObservation),
          }
        : null,
    hitl: null,
    handoff: null,
    objectiveChange: null,
    recovery: null,
    privacy: {
      classification: 'synthetic',
      payloadPolicy: 'content_free_refs_only',
      inlineContent: false,
      managedContentStatus: 'not_applicable',
      managedContentRef: null,
      managedContentDigest: null,
      accessPolicy: 'not_applicable',
    },
    bindings: [],
  };

  for (const envelope of packet.provenance.envelopes) {
    addProvenanceBinding(
      packet,
      'instruction_origin',
      envelope.envelopeRef,
      envelope.instruction.contentDigest,
      'owner_source',
      { subjectRef: envelope.instruction.instructionId },
    );
    addProvenanceBinding(
      packet,
      'actor_identity',
      envelope.actorEvidenceRef,
      envelope.actorEvidenceDigest,
      'owner_source',
      { subjectRef: envelope.actor.ref, subjectKind: envelope.actor.kind },
    );
    addProvenanceBinding(
      packet,
      'lifecycle_observation',
      envelope.lifecycleFreshnessRef,
      envelope.lifecycleFreshnessDigest,
      'runtime_observation',
      {
        subjectRef: envelope.envelopeRef,
        scopeRef: envelope.authority.scope.ref,
        scopeDigest: envelope.authority.scope.digest,
      },
    );
  }
  for (const envelope of packet.provenance.envelopes) {
    for (const causeRef of envelope.causationRefs) {
      const cause = packet.provenance.envelopes.find(item => item.envelopeRef === causeRef);
      addProvenanceBinding(
        packet,
        'causal_predecessor',
        cause.envelopeRef,
        cause.instruction.contentDigest,
        'owner_source',
        { subjectRef: cause.envelopeRef },
      );
    }
  }
  addProvenanceBinding(
    packet,
    'correlation_context',
    'correlation:synthetic-operation',
    'sha256:5353535353535353535353535353535353535353535353535353535353535353',
    'runtime_observation',
  );
  addProvenanceBinding(packet, 'authority_scope', scope.ref, scope.digest, 'owner_source', {
    subjectRef: scope.ref,
    scopeRef: scope.ref,
    scopeDigest: scope.digest,
  });
  addProvenanceBinding(packet, 'rejection_scope', scope.ref, scope.digest, 'owner_source', {
    subjectRef: current.envelopeRef,
    scopeRef: scope.ref,
    scopeDigest: scope.digest,
  });
  addProvenanceBinding(
    packet,
    'rejection_ledger',
    packet.provenance.rejectionGate.ledgerRef,
    packet.provenance.rejectionGate.ledgerDigest,
    'runtime_observation',
    {
      subjectRef: current.envelopeRef,
      scopeRef: scope.ref,
      scopeDigest: scope.digest,
    },
  );
  if (effectClass) {
    const grant = current.authority.grants[0];
    addProvenanceBinding(packet, 'authority_grant', grant.ref, grant.digest, 'owner_source', {
      subjectRef: grant.issuerRef,
      subjectKind: grant.issuerKind,
      scopeRef: grant.scopeRef,
      scopeDigest: grant.scopeDigest,
    });
  }
  if (mode === 'session_control') {
    addProvenanceBinding(
      packet,
      'session_claims',
      current.claims.ref,
      current.claims.digest,
      'runtime_observation',
      {
        subjectRef: current.envelopeRef,
        scopeRef: scope.ref,
        scopeDigest: scope.digest,
      },
    );
    addProvenanceBinding(
      packet,
      'target_observation',
      current.targetObservation.ref,
      current.targetObservation.digest,
      'runtime_observation',
      {
        subjectRef: current.envelopeRef,
        scopeRef: scope.ref,
        scopeDigest: scope.digest,
      },
    );
    for (const [role, record, origin] of [
      ['session_pause_decision', packet.provenance.sessionTransition.pauseDecision, 'owner_source'],
      ['session_checkpoint', packet.provenance.sessionTransition.checkpoint, 'runtime_observation'],
      [
        'session_claim_audit',
        packet.provenance.sessionTransition.claimAudit,
        'runtime_observation',
      ],
    ]) {
      addProvenanceBinding(packet, role, record.ref, record.digest, origin, {
        subjectRef: current.envelopeRef,
        scopeRef: scope.ref,
        scopeDigest: scope.digest,
      });
    }
  }
  return digest(packet);
}

function addDigestRecords(packet, records) {
  for (const [role, record, origin, projection] of records) {
    addProvenanceBinding(packet, role, record.ref, record.digest, origin, projection);
  }
  return digest(packet);
}

function refreshV2Scope(packet) {
  const current = packet.provenance.envelopes.find(
    envelope => envelope.envelopeRef === packet.provenance.currentEnvelopeRef,
  );
  const scope = current.authority.scope;
  Object.assign(scope, {
    runRef: packet.provenance.currentRunRef,
    objectiveRef: packet.provenance.currentObjectiveRef,
    objectiveRevision: packet.provenance.currentObjectiveRevision,
    sessionRef: packet.provenance.currentSessionRef,
    sessionRevision: packet.provenance.currentSessionRevision,
    recoveryEpoch: packet.provenance.currentRecoveryEpoch,
    instructionContentDigest: packet.instruction.contentDigest,
    targetRef: packet.target?.requestedTaskRootRef || null,
    targetDigest: computedTargetDigest(packet.target),
    planRef: packet.plan?.sourcePlan.ref || null,
    planRevision: packet.plan?.planRevision || null,
    phaseRef: packet.plan?.canonicalState.ref || null,
    phaseRevision: packet.plan?.phaseRevision || null,
  });
  scope.digest = computedAuthorityScopeDigest(scope);
  packet.provenance.envelopes.forEach(envelope => {
    envelope.authority.scope = clone(scope);
    envelope.authority.grants.forEach(grant => {
      grant.scopeRef = scope.ref;
      grant.scopeDigest = scope.digest;
    });
  });
  packet.provenance.rejectionGate.scopeRef = scope.ref;
  packet.provenance.rejectionGate.scopeDigest = scope.digest;
  if (packet.provenance.hitl) {
    packet.provenance.hitl.scopeRef = scope.ref;
    packet.provenance.hitl.scopeDigest = scope.digest;
  }
  packet.evidence.find(item => item.ref === scope.ref).digest = scope.digest;
  packet.provenance.bindings
    .filter(item => item.ref === scope.ref)
    .forEach(item => {
      item.digest = scope.digest;
    });
  packet.provenance.bindings
    .filter(item => item.scopeRef === scope.ref)
    .forEach(item => {
      item.scopeDigest = scope.digest;
    });
  return digest(packet);
}

function rebindV2ScopeDigest(packet) {
  const current = packet.provenance.envelopes.find(
    envelope => envelope.envelopeRef === packet.provenance.currentEnvelopeRef,
  );
  const scope = current.authority.scope;
  scope.digest = computedAuthorityScopeDigest(scope);
  packet.provenance.envelopes.forEach(envelope => {
    envelope.authority.scope = clone(scope);
    envelope.authority.grants.forEach(grant => {
      grant.scopeRef = scope.ref;
      grant.scopeDigest = scope.digest;
    });
  });
  packet.provenance.rejectionGate.scopeRef = scope.ref;
  packet.provenance.rejectionGate.scopeDigest = scope.digest;
  if (packet.provenance.hitl) packet.provenance.hitl.scopeDigest = scope.digest;
  packet.evidence.find(item => item.ref === scope.ref).digest = scope.digest;
  packet.provenance.bindings
    .filter(item => item.ref === scope.ref)
    .forEach(item => {
      item.digest = scope.digest;
    });
  packet.provenance.bindings
    .filter(item => item.scopeRef === scope.ref)
    .forEach(item => {
      item.scopeDigest = scope.digest;
    });
  return digest(packet);
}

function completeHandoff(packet) {
  const capsuleRef = 'handoff-capsule:synthetic';
  const capsuleDigest = 'sha256:6969696969696969696969696969696969696969696969696969696969696969';
  const record = suffix => ({
    ref: `handoff:${suffix}`,
    digest: `sha256:${String(60 + record.positions[suffix]).repeat(32)}`,
    scopeRef: 'handoff:synthetic-operation',
    scopeDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
  });
  record.positions = {
    checkpoint: 0,
    seal: 1,
    offer: 2,
    delivery: 3,
    acceptance: 4,
    release: 5,
    transfer: 6,
    claim: 7,
    revalidation: 8,
  };
  packet.provenance.handoff = {
    handoffRef: 'handoff:synthetic-operation',
    scopeDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    capsuleRef,
    capsuleDigest,
    sourceSessionRef: 'session:synthetic-source',
    targetSessionRef: packet.provenance.currentSessionRef,
    checkpoint: record('checkpoint'),
    seal: record('seal'),
    offer: record('offer'),
    delivery: record('delivery'),
    acceptance: record('acceptance'),
    sourceRelease: record('release'),
    ownershipTransfer: record('transfer'),
    targetClaim: record('claim'),
    revalidation: record('revalidation'),
    accepted: true,
    transferred: true,
    revalidated: true,
  };
  const handoffScopeDigest = computedHandoffScopeDigest(packet.provenance.handoff);
  packet.provenance.handoff.scopeDigest = handoffScopeDigest;
  for (const field of [
    'checkpoint',
    'seal',
    'offer',
    'delivery',
    'acceptance',
    'sourceRelease',
    'ownershipTransfer',
    'targetClaim',
    'revalidation',
  ]) {
    packet.provenance.handoff[field].scopeDigest = handoffScopeDigest;
  }
  addDigestRecords(
    packet,
    [
      ['handoff_checkpoint', packet.provenance.handoff.checkpoint, 'runtime_observation'],
      ['handoff_seal', packet.provenance.handoff.seal, 'runtime_observation'],
      ['handoff_offer', packet.provenance.handoff.offer, 'owner_source'],
      ['message_delivery', packet.provenance.handoff.delivery, 'runtime_observation'],
      ['handoff_acceptance', packet.provenance.handoff.acceptance, 'owner_source'],
      ['source_release', packet.provenance.handoff.sourceRelease, 'runtime_observation'],
      ['ownership_transfer', packet.provenance.handoff.ownershipTransfer, 'runtime_observation'],
      ['target_claim', packet.provenance.handoff.targetClaim, 'runtime_observation'],
      ['handoff_revalidation', packet.provenance.handoff.revalidation, 'validator'],
    ].map(([role, scopedRecord, origin]) => [
      role,
      scopedRecord,
      origin,
      {
        subjectRef: packet.provenance.handoff.handoffRef,
        scopeRef: packet.provenance.handoff.handoffRef,
        scopeDigest: handoffScopeDigest,
      },
    ]),
  );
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
  let report = checkAdmission(digest(packet));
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
      packet.target.requestedTaskRootRef = 'workspace:note-/tmp/private';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:note-C:\\Users\\example';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:note-\\\\server\\share\\private';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:file:///Users/example/private';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:opaque:/Users/example/private';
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
      packet.target.requestedTaskRootRef = 'workspace:ssh://git@example.test/path';
    },
    packet => {
      packet.target.requestedTaskRootRef = 'workspace:https://example.test/path?file=/tmp/private';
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
    packet => {
      packet.packetId = 'runtime:10c7f012-14f2-4fbe-9fb7-fdac52efd9a0';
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
  safe.target.writePaths = ['docs/reference/synthetic-operation.md'];
  safe.target.requestedTaskRootRef =
    'workspace:https://example.test/remote/path?next=docs/reference/safe';
  safe.target.observedTaskRootRef = safe.target.requestedTaskRootRef;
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

test('v2 accepts typed current causal chains for all six modes', () => {
  for (const mode of [
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ]) {
    const report = checkAdmission(v2Packet(mode));
    assert.equal(report.decision, 'report_only_candidate', `${mode}: ${JSON.stringify(report)}`);
    assert.equal(report.operationallyVerified, true, mode);
    assert.equal(report.provenanceStatus, 'correlated_supplied_chain', mode);
    assert.equal(report.authorityEffect, 'none', mode);
    assert.equal(report.acceptedAsEvidence, false, mode);
  }
});

test('v2 requires complete provenance but distinguishes missing context from contradiction', () => {
  const missing = v2Packet('single_task');
  missing.provenance = null;
  let report = checkAdmission(digest(missing));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_context_missing'));

  const missingBinding = v2Packet('single_task');
  missingBinding.provenance.bindings = missingBinding.provenance.bindings.filter(
    item => item.role !== 'authority_grant',
  );
  report = checkAdmission(digest(missingBinding));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_missing'));

  const wrongOrigin = v2Packet('single_task');
  wrongOrigin.evidence.find(item => item.ref === wrongOrigin.authority.effectAuthorityRef).origin =
    'validator';
  report = checkAdmission(digest(wrongOrigin));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));
});

test('v2 rejects untyped, orphaned, multiple-current, and lifecycle-drift chains', () => {
  const unknownCause = v2Packet('single_task');
  unknownCause.provenance.envelopes[1].causationRefs = ['envelope:unknown'];
  let report = checkAdmission(digest(unknownCause));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_causal_chain_invalid'));

  const multiple = v2Packet('single_task');
  multiple.provenance.envelopes[0].disposition = 'current';
  report = checkAdmission(digest(multiple));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));

  const drift = v2Packet('single_task');
  drift.provenance.envelopes[1].runRef = 'execution:stale-run';
  report = checkAdmission(digest(drift));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_lifecycle_mismatch'));
});

test('v2 authority issuer must be typed, causal, exact-scope, and channel-valid', () => {
  for (const channel of ['unverified_terminal_input', 'orchestration_message']) {
    const packet = v2Packet('single_task');
    packet.provenance.envelopes[0].channel = channel;
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'not_admitted', `${channel}: ${JSON.stringify(report)}`);
    assert.ok(
      report.findings.some(item => item.id === 'provenance_actor_channel_invalid'),
      JSON.stringify(report),
    );
    assert.ok(
      report.findings.some(item => item.id === 'provenance_authority_evidence_invalid'),
      JSON.stringify(report),
    );
  }

  const coordinator = v2Packet('single_task');
  const root = coordinator.provenance.envelopes[0];
  root.actor = { kind: 'coordinator', ref: 'actor:synthetic-coordinator' };
  root.channel = 'orchestration_message';
  coordinator.provenance.envelopes[1].authority.grants[0].issuerKind = 'coordinator';
  coordinator.provenance.envelopes[1].authority.grants[0].issuerRef = root.actor.ref;
  const report = checkAdmission(digest(coordinator));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_authority_class_forbidden'));
});

test('v2 rejection ledger requires exact fresh HITL after threshold', () => {
  const missing = v2Packet('single_task');
  const current = missing.provenance.envelopes[1];
  current.rejectionFingerprint = 'fingerprint:synthetic-third';
  current.rejectionOrdinal = 3;
  missing.provenance.rejectionGate.basis = 'total_phase';
  missing.provenance.rejectionGate.totalCount = 3;
  missing.provenance.rejectionGate.sameFingerprintCount = 1;
  missing.provenance.rejectionGate.fingerprint = current.rejectionFingerprint;
  let report = checkAdmission(digest(missing));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_hitl_missing'));

  const approved = v2Packet('single_task');
  const approvedCurrent = approved.provenance.envelopes[1];
  const human = approved.provenance.envelopes[0];
  approvedCurrent.rejectionFingerprint = 'fingerprint:synthetic-third';
  approvedCurrent.rejectionOrdinal = 3;
  approved.provenance.rejectionGate.basis = 'total_phase';
  approved.provenance.rejectionGate.totalCount = 3;
  approved.provenance.rejectionGate.sameFingerprintCount = 1;
  approved.provenance.rejectionGate.fingerprint = approvedCurrent.rejectionFingerprint;
  approved.provenance.hitl = {
    decisionRef: 'decision:synthetic-hitl',
    decisionDigest: human.instruction.contentDigest,
    envelopeRef: human.envelopeRef,
    decision: 'approve',
    scopeRef: approvedCurrent.authority.scope.ref,
    scopeDigest: approvedCurrent.authority.scope.digest,
    objectiveRevision: approved.provenance.currentObjectiveRevision,
    instructionDigest: approved.instruction.contentDigest,
    rejectionFingerprint: approvedCurrent.rejectionFingerprint,
    rejectionOrdinal: 3,
    fresh: true,
    revoked: false,
  };
  addProvenanceBinding(
    approved,
    'hitl_decision',
    approved.provenance.hitl.decisionRef,
    approved.provenance.hitl.decisionDigest,
    'owner_source',
    {
      subjectRef: human.envelopeRef,
      subjectKind: 'human_requester',
      scopeRef: approvedCurrent.authority.scope.ref,
      scopeDigest: approvedCurrent.authority.scope.digest,
    },
  );
  report = checkAdmission(digest(approved));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const replayed = clone(approved);
  replayed.provenance.hitl.envelopeRef = replayed.provenance.envelopes[1].envelopeRef;
  report = checkAdmission(digest(replayed));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_hitl_invalid'));

  const repeated = v2Packet('single_task');
  repeated.provenance.envelopes[1].rejectionFingerprint = 'fingerprint:synthetic-repeat';
  repeated.provenance.envelopes[1].rejectionOrdinal = 2;
  repeated.provenance.rejectionGate.basis = 'same_fingerprint';
  repeated.provenance.rejectionGate.totalCount = 2;
  repeated.provenance.rejectionGate.sameFingerprintCount = 2;
  repeated.provenance.rejectionGate.fingerprint = 'fingerprint:synthetic-repeat';
  report = checkAdmission(digest(repeated));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_hitl_missing'));
});

test('v2 pause and resume bind stage-specific session transitions', () => {
  const resume = v2Packet('session_control');
  let report = checkAdmission(resume);
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const missing = v2Packet('session_control');
  missing.provenance.sessionTransition = null;
  report = checkAdmission(digest(missing));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_session_transition_missing'));

  const objectiveDrift = v2Packet('session_control');
  objectiveDrift.provenance.sessionTransition.fromObjectiveRevision = 'objective-rev-0';
  report = checkAdmission(digest(objectiveDrift));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));

  const wrongTarget = v2Packet('session_control');
  wrongTarget.provenance.sessionTransition.targetObservation.ref =
    'target-observation:unrelated-session';
  report = checkAdmission(digest(wrongTarget));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_session_resume_incomplete'));

  const pause = v2Packet('session_control');
  const current = pause.provenance.envelopes[1];
  current.purpose = 'session_pause';
  pause.sessionControl.action = 'pause';
  pause.provenance.sessionTransition.action = 'pause';
  pause.provenance.sessionTransition.fromRecoveryEpoch = pause.provenance.currentRecoveryEpoch;
  pause.provenance.sessionTransition.toRecoveryEpoch = pause.provenance.currentRecoveryEpoch;
  report = checkAdmission(digest(pause));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('v2 handoff separates delivery, acceptance, transfer, claim, and revalidation', () => {
  const handoff = v2Packet('investigation');
  const current = handoff.provenance.envelopes[1];
  current.actor = { kind: 'coordinator', ref: 'actor:synthetic-coordinator' };
  current.purpose = 'coordinator_handoff';
  current.channel = 'sealed_handoff';
  addProvenanceBinding(
    handoff,
    'actor_identity',
    current.actorEvidenceRef,
    current.actorEvidenceDigest,
    'owner_source',
    { subjectRef: current.actor.ref, subjectKind: current.actor.kind },
  );
  completeHandoff(handoff);
  let report = checkAdmission(digest(handoff));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  for (const field of [
    'acceptance',
    'sourceRelease',
    'ownershipTransfer',
    'targetClaim',
    'revalidation',
  ]) {
    const incomplete = clone(handoff);
    incomplete.provenance.handoff[field] = null;
    report = checkAdmission(digest(incomplete));
    assert.equal(report.decision, 'not_admitted', `${field}: ${JSON.stringify(report)}`);
    assert.ok(report.findings.some(item => item.id === 'provenance_handoff_incomplete'));
  }

  const resume = v2Packet('session_control');
  completeHandoff(resume);
  report = checkAdmission(digest(resume));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('v2 material objective change binds HITL, impact, affected owners, and invalidation', () => {
  const packet = v2Packet('single_task');
  const root = packet.provenance.envelopes[0];
  const current = packet.provenance.envelopes[1];
  const changeDigest = 'sha256:7070707070707070707070707070707070707070707070707070707070707070';
  const change = clone(root);
  change.envelopeRef = 'envelope:synthetic-objective-change';
  change.sequence = 1;
  change.purpose = 'objective_change';
  change.channel = 'decision_gate';
  change.instruction = {
    instructionId: 'instruction:synthetic-objective-change',
    revision: 'objective-change-rev-1',
    contentDigest: changeDigest,
  };
  change.objectiveRevision = 'objective-rev-2';
  change.disposition = 'consumed';
  change.predecessorInstructionRef = root.instruction.instructionId;
  change.actorEvidenceRef = 'actor-evidence:synthetic-change-human';
  change.actorEvidenceDigest =
    'sha256:7676767676767676767676767676767676767676767676767676767676767676';
  change.lifecycleFreshnessRef = 'lifecycle:synthetic-objective-change';
  change.lifecycleFreshnessDigest =
    'sha256:7777777777777777777777777777777777777777777777777777777777777777';
  change.causationRefs = [root.envelopeRef];
  current.sequence = 2;
  current.purpose = 'execution_request';
  current.objectiveRevision = 'objective-rev-2';
  current.predecessorInstructionRef = change.instruction.instructionId;
  current.causationRefs = [change.envelopeRef];
  packet.provenance.currentObjectiveRevision = current.objectiveRevision;
  packet.provenance.envelopes = [root, change, current];
  const priorEffectAuthorityRef = packet.authority.effectAuthorityRef;
  const successorEffectAuthorityRef = 'authority:synthetic-successor-owner';
  const successorEffectAuthorityDigest =
    'sha256:9595959595959595959595959595959595959595959595959595959595959595';
  packet.authority.effectAuthorityRef = successorEffectAuthorityRef;
  current.authority.grants[0].ref = successorEffectAuthorityRef;
  current.authority.grants[0].digest = successorEffectAuthorityDigest;
  addEvidence(
    packet,
    evidence(successorEffectAuthorityRef, successorEffectAuthorityDigest, 'owner_source', '41', [
      'effect_authority',
    ]),
  );
  packet.provenance.bindings = packet.provenance.bindings.filter(
    item => !(item.role === 'authority_grant' && item.ref === priorEffectAuthorityRef),
  );
  addProvenanceBinding(
    packet,
    'authority_grant',
    successorEffectAuthorityRef,
    successorEffectAuthorityDigest,
    'owner_source',
    {
      subjectRef: current.authority.grants[0].issuerRef,
      subjectKind: current.authority.grants[0].issuerKind,
      scopeRef: current.authority.grants[0].scopeRef,
      scopeDigest: current.authority.grants[0].scopeDigest,
    },
  );
  packet.provenance.hitl = {
    decisionRef: 'decision:synthetic-objective-change',
    decisionDigest: changeDigest,
    envelopeRef: change.envelopeRef,
    decision: 'approve',
    scopeRef: current.authority.scope.ref,
    scopeDigest: current.authority.scope.digest,
    objectiveRevision: current.objectiveRevision,
    instructionDigest: packet.instruction.contentDigest,
    rejectionFingerprint: null,
    rejectionOrdinal: 0,
    fresh: true,
    revoked: false,
  };
  packet.provenance.objectiveChange = {
    material: true,
    changeRef: 'change:synthetic-objective',
    changeDigest,
    priorObjectiveRevision: 'objective-rev-1',
    impactReview: {
      ref: 'change-impact:synthetic',
      digest: 'sha256:7171717171717171717171717171717171717171717171717171717171717171',
    },
    checkpoint: {
      ref: 'change-checkpoint:synthetic',
      digest: 'sha256:7272727272727272727272727272727272727272727272727272727272727272',
    },
    affectedOwnerRefs: ['owner:writer'],
    affectedOwnerDigest: 'sha256:7878787878787878787878787878787878787878787878787878787878787878',
    ownerAcknowledgements: [
      {
        ownerRef: 'owner:writer',
        ref: 'owner-ack:synthetic-writer',
        digest: 'sha256:7373737373737373737373737373737373737373737373737373737373737373',
        changeRef: 'change:synthetic-objective',
        changeDigest,
        priorObjectiveRevision: 'objective-rev-1',
        successorObjectiveRevision: current.objectiveRevision,
        affectedOwnerDigest:
          'sha256:7878787878787878787878787878787878787878787878787878787878787878',
      },
    ],
    invalidatedEvidenceRefs: [priorEffectAuthorityRef],
    successorObjectiveRevision: current.objectiveRevision,
    decision: 'approve_successor',
  };
  refreshV2Scope(packet);
  for (const envelope of [change]) {
    addProvenanceBinding(
      packet,
      'instruction_origin',
      envelope.envelopeRef,
      envelope.instruction.contentDigest,
      'owner_source',
      { subjectRef: envelope.instruction.instructionId },
    );
    addProvenanceBinding(
      packet,
      'actor_identity',
      envelope.actorEvidenceRef,
      envelope.actorEvidenceDigest,
      'owner_source',
      { subjectRef: envelope.actor.ref, subjectKind: envelope.actor.kind },
    );
    addProvenanceBinding(
      packet,
      'lifecycle_observation',
      envelope.lifecycleFreshnessRef,
      envelope.lifecycleFreshnessDigest,
      'runtime_observation',
      {
        subjectRef: envelope.envelopeRef,
        scopeRef: envelope.authority.scope.ref,
        scopeDigest: envelope.authority.scope.digest,
      },
    );
  }
  addProvenanceBinding(
    packet,
    'causal_predecessor',
    change.envelopeRef,
    change.instruction.contentDigest,
    'owner_source',
    { subjectRef: change.envelopeRef },
  );
  addDigestRecords(packet, [
    [
      'hitl_decision',
      {
        ref: packet.provenance.hitl.decisionRef,
        digest: packet.provenance.hitl.decisionDigest,
      },
      'owner_source',
      {
        subjectRef: change.envelopeRef,
        subjectKind: 'human_requester',
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    ],
    [
      'change_impact',
      packet.provenance.objectiveChange.impactReview,
      'owner_source',
      {
        subjectRef: packet.provenance.objectiveChange.changeRef,
        scopeRef: packet.provenance.objectiveChange.changeRef,
        scopeDigest: packet.provenance.objectiveChange.changeDigest,
      },
    ],
    [
      'change_checkpoint',
      packet.provenance.objectiveChange.checkpoint,
      'runtime_observation',
      {
        subjectRef: packet.provenance.objectiveChange.changeRef,
        scopeRef: packet.provenance.objectiveChange.changeRef,
        scopeDigest: packet.provenance.objectiveChange.changeDigest,
      },
    ],
    [
      'owner_acknowledgement',
      packet.provenance.objectiveChange.ownerAcknowledgements[0],
      'owner_source',
      {
        subjectRef: packet.provenance.objectiveChange.ownerAcknowledgements[0].ownerRef,
        scopeRef: packet.provenance.objectiveChange.changeRef,
        scopeDigest: packet.provenance.objectiveChange.changeDigest,
      },
    ],
  ]);
  let report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const missingAck = clone(packet);
  missingAck.provenance.objectiveChange.ownerAcknowledgements = [];
  report = checkAdmission(digest(missingAck));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));

  const reused = clone(packet);
  reused.provenance.objectiveChange.invalidatedEvidenceRefs = [reused.authority.effectAuthorityRef];
  report = checkAdmission(digest(reused));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_objective_change_incomplete'));

  const plainRefReused = clone(packet);
  plainRefReused.provenance.objectiveChange.invalidatedEvidenceRefs = [
    plainRefReused.output.contractRef,
  ];
  report = checkAdmission(digest(plainRefReused));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_objective_change_incomplete'));

  const unsafeDecision = v2Packet('single_task');
  unsafeDecision.provenance.envelopes[1].actor = {
    kind: 'human_requester',
    ref: 'actor:synthetic-human',
  };
  unsafeDecision.provenance.envelopes[1].purpose = 'objective_change';
  unsafeDecision.provenance.envelopes[1].channel = 'direct_user_input';
  report = checkAdmission(digest(unsafeDecision));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_objective_change_incomplete'));
});

test('v2 rollback requires separate owner decision, safety checkpoint, and forward epoch', () => {
  const packet = v2Packet('session_control');
  const current = packet.provenance.envelopes[1];
  const ownerDecisionEnvelope = packet.provenance.envelopes[2];
  const ownerDecisionDigest =
    'sha256:7575757575757575757575757575757575757575757575757575757575757575';
  current.purpose = 'rollback_request';
  ownerDecisionEnvelope.purpose = 'recovery_decision';
  ownerDecisionEnvelope.instruction.contentDigest = ownerDecisionDigest;
  packet.evidence.find(item => item.ref === ownerDecisionEnvelope.envelopeRef).digest =
    ownerDecisionDigest;
  packet.provenance.bindings.find(
    item => item.role === 'instruction_origin' && item.ref === ownerDecisionEnvelope.envelopeRef,
  ).digest = ownerDecisionDigest;
  packet.provenance.bindings.find(
    item => item.role === 'causal_predecessor' && item.ref === ownerDecisionEnvelope.envelopeRef,
  ).digest = ownerDecisionDigest;
  packet.sessionControl.action = 'recover';
  packet.provenance.sessionTransition = null;
  packet.provenance.recovery = {
    recoveryRef: 'recovery:synthetic-operation',
    decisionEnvelopeRef: ownerDecisionEnvelope.envelopeRef,
    scopeDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    targetRef: packet.target.requestedTaskRootRef,
    ownedPathsDigest: computedOwnedPathsDigest(packet.target),
    checkpoint: {
      ref: 'recovery-checkpoint:synthetic',
      digest: 'sha256:7474747474747474747474747474747474747474747474747474747474747474',
      scopeRef: 'recovery:synthetic-operation',
      scopeDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
    ownerDecision: {
      ref: 'recovery-decision:synthetic',
      digest: ownerDecisionDigest,
      scopeRef: 'recovery:synthetic-operation',
      scopeDigest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
    mode: 'fork_from_checkpoint',
    fromRecoveryEpoch: 'recovery-epoch-1',
    toRecoveryEpoch: packet.provenance.currentRecoveryEpoch,
    historyRewrite: false,
  };
  packet.provenance.recovery.scopeDigest = computedRecoveryScopeDigest(packet.provenance.recovery);
  packet.provenance.recovery.checkpoint.scopeDigest = packet.provenance.recovery.scopeDigest;
  packet.provenance.recovery.ownerDecision.scopeDigest = packet.provenance.recovery.scopeDigest;
  addDigestRecords(packet, [
    [
      'recovery_checkpoint',
      packet.provenance.recovery.checkpoint,
      'runtime_observation',
      {
        subjectRef: packet.provenance.recovery.recoveryRef,
        scopeRef: packet.provenance.recovery.recoveryRef,
        scopeDigest: packet.provenance.recovery.scopeDigest,
      },
    ],
    [
      'recovery_decision',
      packet.provenance.recovery.ownerDecision,
      'owner_source',
      {
        subjectRef: packet.provenance.recovery.recoveryRef,
        subjectKind: 'human_requester',
        scopeRef: packet.provenance.recovery.recoveryRef,
        scopeDigest: packet.provenance.recovery.scopeDigest,
      },
    ],
  ]);
  let report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const wrongOrigin = clone(packet);
  wrongOrigin.evidence.find(
    item => item.ref === wrongOrigin.provenance.recovery.ownerDecision.ref,
  ).origin = 'validator';
  report = checkAdmission(digest(wrongOrigin));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));

  const sameEpoch = clone(packet);
  sameEpoch.provenance.recovery.fromRecoveryEpoch = sameEpoch.provenance.recovery.toRecoveryEpoch;
  report = checkAdmission(digest(sameEpoch));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));

  for (const mutate of [
    candidate => {
      candidate.provenance.recovery.targetRef = 'workspace:unrelated-target';
    },
    candidate => {
      candidate.provenance.recovery.ownedPathsDigest =
        'sha256:9696969696969696969696969696969696969696969696969696969696969696';
    },
    candidate => {
      candidate.provenance.recovery.fromRecoveryEpoch = 'recovery-epoch-unrelated';
    },
    candidate => {
      candidate.sessionControl.action = 'cancel';
    },
  ]) {
    const invalid = clone(packet);
    mutate(invalid);
    report = checkAdmission(digest(invalid));
    assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
    assert.ok(report.findings.some(item => item.id === 'provenance_recovery_invalid'));
  }
});

test('malformed v2 packets are structurally denied without throwing', () => {
  const malformed = v2Packet('single_task');
  delete malformed.integrity;
  assert.doesNotThrow(() => checkAdmission(malformed));
  const report = checkAdmission(malformed);
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.equal(report.decision, 'not_admitted');
});

test('v2 mode and purpose matrix rejects latent privileged grants', () => {
  const investigation = v2Packet('investigation');
  const current = investigation.provenance.envelopes[1];
  const authorityRef = 'authority:latent-write';
  const authorityDigest = 'sha256:8181818181818181818181818181818181818181818181818181818181818181';
  current.authority.requestedClasses = ['workspace_write'];
  current.authority.grants = [
    {
      authorityClass: 'workspace_write',
      ref: authorityRef,
      digest: authorityDigest,
      issuerKind: 'human_requester',
      issuerRef: investigation.provenance.envelopes[0].actor.ref,
      scopeRef: current.authority.scope.ref,
      scopeDigest: current.authority.scope.digest,
      fresh: true,
      revoked: false,
    },
  ];
  addProvenanceBinding(
    investigation,
    'authority_grant',
    authorityRef,
    authorityDigest,
    'owner_source',
  );
  let report = checkAdmission(digest(investigation));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_authority_class_forbidden'));

  const observe = v2Packet('session_control');
  observe.sessionControl.action = 'observe';
  observe.authority.effectRequested = false;
  observe.authority.effectAuthorityRef = null;
  observe.authority.capabilityEvidenceRefs = [];
  observe.intake = null;
  observe.target.mutationIntent = 'none';
  observe.provenance.envelopes[1].purpose = 'observation';
  observe.provenance.envelopes[1].authority.requestedClasses = [];
  observe.provenance.envelopes[1].authority.grants = [];
  observe.provenance.sessionTransition = null;
  refreshV2Scope(observe);
  report = checkAdmission(digest(observe));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('v2 validator finding cannot self-authorize correction while a human grant can', () => {
  const invalid = v2Packet('single_task');
  const invalidCurrent = invalid.provenance.envelopes[1];
  invalidCurrent.actor = { kind: 'validator', ref: 'actor:synthetic-validator' };
  invalidCurrent.purpose = 'validator_finding';
  invalidCurrent.channel = 'validator_report';
  invalidCurrent.authority.requestedClasses.push('correction');
  invalidCurrent.authority.grants.push({
    authorityClass: 'correction',
    ref: 'authority:validator-correction',
    digest: 'sha256:8282828282828282828282828282828282828282828282828282828282828282',
    issuerKind: 'validator',
    issuerRef: invalidCurrent.actor.ref,
    scopeRef: invalidCurrent.authority.scope.ref,
    scopeDigest: invalidCurrent.authority.scope.digest,
    fresh: true,
    revoked: false,
  });
  addProvenanceBinding(
    invalid,
    'authority_grant',
    'authority:validator-correction',
    invalidCurrent.authority.grants[1].digest,
    'owner_source',
  );
  let report = checkAdmission(digest(invalid));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_authority_class_forbidden'));

  const valid = v2Packet('single_task');
  const validCurrent = valid.provenance.envelopes[1];
  validCurrent.purpose = 'correction_request';
  validCurrent.authority.requestedClasses.push('correction');
  validCurrent.authority.grants.push({
    authorityClass: 'correction',
    ref: 'authority:human-correction',
    digest: 'sha256:8383838383838383838383838383838383838383838383838383838383838383',
    issuerKind: 'human_requester',
    issuerRef: valid.provenance.envelopes[0].actor.ref,
    scopeRef: validCurrent.authority.scope.ref,
    scopeDigest: validCurrent.authority.scope.digest,
    fresh: true,
    revoked: false,
  });
  addProvenanceBinding(
    valid,
    'authority_grant',
    'authority:human-correction',
    validCurrent.authority.grants[1].digest,
    'owner_source',
    {
      subjectRef: validCurrent.authority.grants[1].issuerRef,
      subjectKind: validCurrent.authority.grants[1].issuerKind,
      scopeRef: validCurrent.authority.grants[1].scopeRef,
      scopeDigest: validCurrent.authority.grants[1].scopeDigest,
    },
  );
  report = checkAdmission(digest(valid));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('v2 delivery requires exact human HITL and external-effect authority', () => {
  const packet = v2Packet('single_task');
  const current = packet.provenance.envelopes[1];
  const human = packet.provenance.envelopes[0];
  current.purpose = 'delivery_request';
  current.authority.requestedClasses.push('external_effect');
  current.authority.grants.push({
    authorityClass: 'external_effect',
    ref: 'authority:synthetic-delivery',
    digest: 'sha256:8484848484848484848484848484848484848484848484848484848484848484',
    issuerKind: 'human_requester',
    issuerRef: human.actor.ref,
    scopeRef: current.authority.scope.ref,
    scopeDigest: current.authority.scope.digest,
    fresh: true,
    revoked: false,
  });
  addProvenanceBinding(
    packet,
    'authority_grant',
    current.authority.grants[1].ref,
    current.authority.grants[1].digest,
    'owner_source',
    {
      subjectRef: current.authority.grants[1].issuerRef,
      subjectKind: current.authority.grants[1].issuerKind,
      scopeRef: current.authority.grants[1].scopeRef,
      scopeDigest: current.authority.grants[1].scopeDigest,
    },
  );
  let report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'require_context', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_hitl_missing'));

  packet.provenance.hitl = {
    decisionRef: 'decision:synthetic-delivery',
    decisionDigest: human.instruction.contentDigest,
    envelopeRef: human.envelopeRef,
    decision: 'approve',
    scopeRef: current.authority.scope.ref,
    scopeDigest: current.authority.scope.digest,
    objectiveRevision: current.objectiveRevision,
    instructionDigest: packet.instruction.contentDigest,
    rejectionFingerprint: null,
    rejectionOrdinal: 0,
    fresh: true,
    revoked: false,
  };
  addProvenanceBinding(
    packet,
    'hitl_decision',
    packet.provenance.hitl.decisionRef,
    packet.provenance.hitl.decisionDigest,
    'owner_source',
    {
      subjectRef: human.envelopeRef,
      subjectKind: 'human_requester',
      scopeRef: current.authority.scope.ref,
      scopeDigest: current.authority.scope.digest,
    },
  );
  report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));
});

test('v2 common capsule and scope digests reject cross-packet receipt mixing', () => {
  const handoff = v2Packet('session_control');
  completeHandoff(handoff);
  handoff.provenance.handoff.targetClaim.scopeDigest =
    'sha256:8686868686868686868686868686868686868686868686868686868686868686';
  let report = checkAdmission(digest(handoff));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));

  const recovery = v2Packet('session_control');
  recovery.provenance.envelopes[1].purpose = 'rollback_request';
  recovery.sessionControl.action = 'recover';
  recovery.provenance.sessionTransition = null;
  recovery.provenance.recovery = {
    recoveryRef: 'recovery:mixed',
    decisionEnvelopeRef: recovery.provenance.envelopes[2].envelopeRef,
    scopeDigest: 'sha256:8787878787878787878787878787878787878787878787878787878787878787',
    targetRef: 'target:synthetic',
    ownedPathsDigest: 'sha256:8888888888888888888888888888888888888888888888888888888888888888',
    checkpoint: {
      ref: 'recovery-checkpoint:mixed',
      digest: 'sha256:8989898989898989898989898989898989898989898989898989898989898989',
      scopeRef: 'recovery:other',
      scopeDigest: 'sha256:8787878787878787878787878787878787878787878787878787878787878787',
    },
    ownerDecision: {
      ref: 'recovery-decision:mixed',
      digest: 'sha256:9090909090909090909090909090909090909090909090909090909090909090',
      scopeRef: 'recovery:mixed',
      scopeDigest: 'sha256:8787878787878787878787878787878787878787878787878787878787878787',
    },
    mode: 'resume',
    fromRecoveryEpoch: 'recovery-epoch-1',
    toRecoveryEpoch: recovery.provenance.currentRecoveryEpoch,
    historyRewrite: false,
  };
  addDigestRecords(recovery, [
    ['recovery_checkpoint', recovery.provenance.recovery.checkpoint, 'runtime_observation'],
    ['recovery_decision', recovery.provenance.recovery.ownerDecision, 'owner_source'],
  ]);
  report = checkAdmission(digest(recovery));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));
});

test('v2 privacy status matrix is content-free and fail-closed', () => {
  for (const status of ['access_denied', 'unavailable']) {
    const packet = v2Packet('single_task');
    packet.provenance.privacy = {
      classification: 'managed_content_ref',
      payloadPolicy: 'content_free_refs_only',
      inlineContent: false,
      managedContentStatus: status,
      managedContentRef: null,
      managedContentDigest: null,
      accessPolicy: 'explicit_owner_authorization_required',
    };
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'report_only_candidate', `${status}: ${JSON.stringify(report)}`);
  }

  const available = v2Packet('single_task');
  available.provenance.privacy = {
    classification: 'managed_content_ref',
    payloadPolicy: 'content_free_refs_only',
    inlineContent: false,
    managedContentStatus: 'classified_available',
    managedContentRef: 'managed-content:synthetic',
    managedContentDigest: 'sha256:9191919191919191919191919191919191919191919191919191919191919191',
    accessPolicy: 'explicit_owner_authorization_required',
  };
  addProvenanceBinding(
    available,
    'managed_content',
    available.provenance.privacy.managedContentRef,
    available.provenance.privacy.managedContentDigest,
    'provider_readback',
  );
  let report = checkAdmission(digest(available));
  assert.equal(report.decision, 'report_only_candidate', JSON.stringify(report));

  const mismatched = clone(available);
  mismatched.provenance.privacy.managedContentStatus = 'unavailable';
  report = checkAdmission(digest(mismatched));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_privacy_policy_invalid'));
});

test('v2 schema enforces closed vocabulary and bounded portable cardinality', () => {
  const tooMany = v2Packet('single_task');
  while (tooMany.provenance.envelopes.length < 33) {
    const extra = clone(tooMany.provenance.envelopes[0]);
    extra.envelopeRef = `envelope:extra-${tooMany.provenance.envelopes.length}`;
    extra.sequence = tooMany.provenance.envelopes.length;
    tooMany.provenance.envelopes.push(extra);
  }
  let report = checkAdmission(digest(tooMany));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));

  const unknown = v2Packet('single_task');
  unknown.provenance.envelopes[1].actor.kind = 'impersonated_user';
  report = checkAdmission(digest(unknown));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
});

test('v2 authority scope binds every current execution projection', () => {
  const mutations = [
    scope => {
      scope.runRef = 'execution:other-run';
    },
    scope => {
      scope.objectiveRef = 'objective:other';
    },
    scope => {
      scope.objectiveRevision = 'objective-rev-other';
    },
    scope => {
      scope.sessionRef = 'session:other';
    },
    scope => {
      scope.sessionRevision = 'session-rev-other';
    },
    scope => {
      scope.recoveryEpoch = 'recovery-epoch-other';
    },
    scope => {
      scope.instructionContentDigest =
        'sha256:9292929292929292929292929292929292929292929292929292929292929292';
    },
    scope => {
      scope.targetRef = 'workspace:other-task-root';
    },
    scope => {
      scope.targetDigest =
        'sha256:9393939393939393939393939393939393939393939393939393939393939393';
    },
    scope => {
      scope.planRef = 'plan:other';
    },
    scope => {
      scope.planRevision = 'plan-rev-other';
    },
    scope => {
      scope.phaseRef = 'phase:other';
    },
    scope => {
      scope.phaseRevision = 'phase-rev-other';
    },
  ];
  for (const mutateScope of mutations) {
    const packet = v2Packet('loop');
    const current = packet.provenance.envelopes[1];
    mutateScope(current.authority.scope);
    rebindV2ScopeDigest(packet);
    const report = checkAdmission(digest(packet));
    assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
    assert.ok(
      report.findings.some(item => item.id === 'provenance_authority_evidence_invalid'),
      JSON.stringify(report),
    );
  }
});

test('v2 preserves stale history without inheriting replay authority', () => {
  const replayIssuer = v2Packet('single_task');
  replayIssuer.provenance.envelopes[0].disposition = 'replay_only';
  replayIssuer.provenance.envelopes[0].runRef = 'execution:stale-history';
  let report = checkAdmission(digest(replayIssuer));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_authority_evidence_invalid'));

  const currentReplay = v2Packet('single_task');
  currentReplay.provenance.envelopes[1].channel = 'replay';
  currentReplay.provenance.envelopes[1].disposition = 'replay_only';
  report = checkAdmission(digest(currentReplay));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_replay_authority_forbidden'));

  const staleRun = v2Packet('single_task');
  staleRun.provenance.envelopes[1].runRef = 'execution:stale-history';
  report = checkAdmission(digest(staleRun));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_lifecycle_mismatch'));
});

test('v2 HITL must name the exact fresh current-scope decision envelope', () => {
  const packet = v2Packet('single_task');
  const current = packet.provenance.envelopes[1];
  const human = packet.provenance.envelopes[0];
  current.rejectionFingerprint = 'fingerprint:synthetic-third';
  current.rejectionOrdinal = 3;
  packet.provenance.rejectionGate.basis = 'total_phase';
  packet.provenance.rejectionGate.totalCount = 3;
  packet.provenance.rejectionGate.sameFingerprintCount = 1;
  packet.provenance.rejectionGate.fingerprint = current.rejectionFingerprint;
  packet.provenance.hitl = {
    decisionRef: 'decision:synthetic-stale-hitl',
    decisionDigest: 'sha256:9494949494949494949494949494949494949494949494949494949494949494',
    envelopeRef: human.envelopeRef,
    decision: 'approve',
    scopeRef: current.authority.scope.ref,
    scopeDigest: current.authority.scope.digest,
    objectiveRevision: current.objectiveRevision,
    instructionDigest: packet.instruction.contentDigest,
    rejectionFingerprint: current.rejectionFingerprint,
    rejectionOrdinal: 3,
    fresh: false,
    revoked: false,
  };
  addProvenanceBinding(
    packet,
    'hitl_decision',
    packet.provenance.hitl.decisionRef,
    packet.provenance.hitl.decisionDigest,
    'owner_source',
  );
  const report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_hitl_invalid'));
});

test('privacy scan preserves credential-free remote URI absolute-looking paths', () => {
  for (const uri of [
    'workspace:https://example.test/tmp/remote-artifact',
    'workspace:ssh://example.test/Users/synthetic/repository',
  ]) {
    const packet = basePacket('single_task');
    packet.target.requestedTaskRootRef = uri;
    packet.target.observedTaskRootRef = uri;
    const report = checkAdmission(digest(packet));
    assert.ok(
      !report.findings.some(item => item.id === 'sensitive_payload'),
      `${uri}: ${JSON.stringify(report)}`,
    );
  }
});

test('v2 evidence bindings reject actor and authority subject or scope relabelling', () => {
  const actorRelabelled = v2Packet('single_task');
  actorRelabelled.provenance.envelopes[1].actor.ref = 'actor:relabelled-worker';
  let report = checkAdmission(digest(actorRelabelled));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));

  const grantRelabelled = v2Packet('single_task');
  const grant = grantRelabelled.provenance.envelopes[1].authority.grants[0];
  grantRelabelled.provenance.bindings.find(
    item => item.role === 'authority_grant' && item.ref === grant.ref,
  ).subjectRef = 'actor:unrelated-owner';
  report = checkAdmission(digest(grantRelabelled));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));

  const lifecycleRelabelled = v2Packet('single_task');
  lifecycleRelabelled.provenance.bindings.find(
    item =>
      item.role === 'lifecycle_observation' && item.subjectRef === 'envelope:synthetic-current',
  ).scopeDigest = 'sha256:9999999999999999999999999999999999999999999999999999999999999999';
  report = checkAdmission(digest(lifecycleRelabelled));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));
});

test('v2 handoff aggregate binds one immutable causal capsule projection', () => {
  const packet = v2Packet('session_control');
  completeHandoff(packet);
  packet.provenance.handoff.handoffRef = 'handoff:relabelled-operation';
  let report = checkAdmission(digest(packet));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_handoff_incomplete'));
  assert.ok(report.findings.some(item => item.id === 'provenance_evidence_binding_invalid'));

  const capsuleRelabelled = v2Packet('session_control');
  completeHandoff(capsuleRelabelled);
  capsuleRelabelled.provenance.handoff.capsuleRef = 'handoff-capsule:unrelated';
  report = checkAdmission(digest(capsuleRelabelled));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_handoff_incomplete'));

  const topScopeRelabelled = v2Packet('session_control');
  completeHandoff(topScopeRelabelled);
  topScopeRelabelled.provenance.handoff.scopeDigest =
    'sha256:9797979797979797979797979797979797979797979797979797979797979797';
  report = checkAdmission(digest(topScopeRelabelled));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_handoff_incomplete'));
});

test('v2 bounds packet bytes and evidence cardinality without changing v1 decisions', () => {
  const longPacketId = v2Packet('single_task');
  longPacketId.packetId = `packet:${'x'.repeat(10000)}`;
  let report = checkAdmission(digest(longPacketId));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_payload_limit_exceeded'));

  const oversized = v2Packet('single_task');
  oversized.provenance.bindings[0].subjectRef = `subject:${'x'.repeat(270000)}`;
  report = checkAdmission(digest(oversized));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_payload_limit_exceeded'));

  const tooMuchEvidence = v2Packet('single_task');
  while (tooMuchEvidence.evidence.length <= 256) {
    const position = tooMuchEvidence.evidence.length;
    addEvidence(
      tooMuchEvidence,
      evidence(
        `evidence:bounded-${position}`,
        `sha256:${position.toString(16).padStart(64, '0')}`,
        'runtime_observation',
        String(position % 60).padStart(2, '0'),
      ),
    );
  }
  report = checkAdmission(digest(tooMuchEvidence));
  assert.equal(report.structurallyValid, false, JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_payload_limit_exceeded'));

  const legacy = basePacket('single_task');
  while (legacy.evidence.length <= 256) {
    const position = legacy.evidence.length;
    addEvidence(
      legacy,
      evidence(
        `evidence:legacy-${position}`,
        `sha256:${position.toString(16).padStart(64, '0')}`,
        'runtime_observation',
        String(position % 60).padStart(2, '0'),
      ),
    );
  }
  report = checkAdmission(digest(legacy));
  assert.ok(
    !report.findings.some(item => item.id === 'provenance_payload_limit_exceeded'),
    JSON.stringify(report),
  );
});

test('privacy scan distinguishes safe URI fragments and encoded local or secret material', () => {
  const safe = basePacket('single_task');
  safe.target.requestedTaskRootRef = 'workspace:https://example.test/#/docs/reference';
  safe.target.observedTaskRootRef = safe.target.requestedTaskRootRef;
  let report = checkAdmission(digest(safe));
  assert.ok(!report.findings.some(item => item.id === 'sensitive_payload'), JSON.stringify(report));

  for (const unsafeValue of [
    'workspace:https://example.test/#/tmp/private',
    'workspace:https://example.test/path?next=%2Fprivate%2Fpayload',
    'ghp%5Fabcdefghijklmnopqrstuvwxyz123456',
    'sk%2Dproj%2Dabcdefghijklmnopqrstuvwxyz123456',
  ]) {
    const packet = basePacket('single_task');
    packet.target.requestedTaskRootRef = unsafeValue;
    report = checkAdmission(digest(packet));
    assert.ok(
      report.findings.some(item => item.id === 'sensitive_payload'),
      `${unsafeValue}: ${JSON.stringify(report)}`,
    );
  }

  const syntheticManagedAccess = v2Packet('single_task');
  syntheticManagedAccess.provenance.privacy.accessPolicy = 'explicit_owner_authorization_required';
  report = checkAdmission(digest(syntheticManagedAccess));
  assert.equal(report.decision, 'not_admitted', JSON.stringify(report));
  assert.ok(report.findings.some(item => item.id === 'provenance_privacy_policy_invalid'));
});

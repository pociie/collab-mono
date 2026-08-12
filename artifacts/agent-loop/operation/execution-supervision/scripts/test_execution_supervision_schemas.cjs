#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const schemaDirectory = path.resolve(__dirname, '../schemas');
const snapshotSchema = JSON.parse(
  fs.readFileSync(path.join(schemaDirectory, 'execution-supervision-snapshot.schema.json'), 'utf8'),
);
const decisionSchema = JSON.parse(
  fs.readFileSync(path.join(schemaDirectory, 'hitl-decision-packet.schema.json'), 'utf8'),
);
const checkpointSchema = JSON.parse(
  fs.readFileSync(
    path.join(schemaDirectory, 'orchestration-supervision-checkpoint.schema.json'),
    'utf8',
  ),
);
const inspectionRequestSchema = JSON.parse(
  fs.readFileSync(path.join(schemaDirectory, 'bottleneck-inspection-request.schema.json'), 'utf8'),
);
const inspectionReportSchema = JSON.parse(
  fs.readFileSync(path.join(schemaDirectory, 'bottleneck-inspection-report.schema.json'), 'utf8'),
);

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
ajv.addSchema(decisionSchema);
const validate = ajv.compile(snapshotSchema);
const validateCheckpoint = ajv.compile(checkpointSchema);
const validateInspectionRequest = ajv.compile(inspectionRequestSchema);
const validateInspectionReport = ajv.compile(inspectionReportSchema);

const head = '1'.repeat(40);
const digest = 'a'.repeat(64);
const decisionPacket = {
  schemaVersion: 1,
  gateRef: 'gate:policy',
  decisionRef: 'decision:policy',
  decisionOwnerRef: 'human:owner',
  decisionScope: 'policy_values',
  selectedAction: 'resolve_policy_values',
  reviewedSnapshotDigest: digest,
  reviewedTargetHead: head,
  reviewedAssignmentSetDigest: digest,
  reviewedGoverningContractDigest: digest,
  allowedWrites: ['docs/owned.md'],
  forbiddenWrites: ['apps'],
  resolvedFields: ['policyRef'],
  deferredFields: ['retentionDays'],
  authorityEffect: 'no_change',
  activationEffect: 'none',
  capabilityOwnerDecisionRefs: [],
  evidenceRefs: ['message:policy'],
  decidedAt: '2026-08-10T09:59:00Z',
  invalidationConditions: [
    'snapshot_digest_changed',
    'target_head_changed',
    'assignment_set_changed',
    'governing_contract_changed',
  ],
};

const valid = {
  schemaVersion: 1,
  snapshot: {
    capturedAt: '2026-08-10T10:00:00Z',
    repository: {
      id: 'collab-mono',
      integrationTargetRef: 'refs/heads/integration',
      expectedTargetHead: head,
      observedTargetHead: head,
      dirtyStateDigest: digest,
      assignmentSetDigest: digest,
      governingContractDigest: digest,
      expectedToolchain: { node: '22.x', npm: '10.9.2' },
      observedToolchain: { node: '22.x', npm: '10.9.2' },
    },
    runtime: {
      canonicalConsumerCount: 1,
      unresolvedLifecycleEvents: 0,
      projectionDivergence: false,
      dispatchCapabilityFailureCount: 0,
      environmentFingerprintChanged: false,
      pendingReviews: 0,
      reviewCapacity: 1,
      pendingIntegrations: 0,
      integrationCapacity: 1,
    },
    assignments: [
      {
        id: 'writer-1',
        title: 'Writer',
        ownerRef: 'owner:writer',
        access: 'writer',
        state: 'running',
        worktreeId: 'worktree:writer',
        expectedBase: head,
        observedBase: head,
        writePaths: ['docs/owned.md'],
        conflictDomains: ['governance:owned'],
        liveness: 'fresh',
        sourceMutationObserved: false,
        authorityState: 'preserved',
      },
    ],
    candidates: [],
    gates: [
      {
        gateRef: 'gate:policy',
        kind: 'policy_values',
        required: true,
        state: 'resolved',
        decisionRef: 'decision:policy',
      },
    ],
    sensitiveDataObserved: false,
  },
  snapshotDigest: digest,
  decisionPackets: [decisionPacket],
};

assert.equal(validate(valid), true, JSON.stringify(validate.errors, null, 2));

const checkpoint = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../examples/startup-mcp-stall.example.json'), 'utf8'),
);
assert.equal(
  validateCheckpoint(checkpoint),
  true,
  JSON.stringify(validateCheckpoint.errors, null, 2),
);

const inspectionRequest = {
  schemaVersion: 'bottleneck-inspection-request/v1',
  requestRef: 'inspection:fixture',
  runRef: 'run:fixture',
  assignmentRef: 'assignment:fixture',
  taskRef: 'task:fixture',
  dispatchRef: 'dispatch:fixture',
  snapshotRef: '.collab/memory/supervision/fixture.json',
  snapshotDigest: digest,
  progressFingerprint: 'worker.no_progress',
  checkpointCount: 2,
  evidenceRefs: ['task:fixture'],
  authorityMode: 'independent_validation',
  allowedActions: ['read_canonical_runtime_facts', 'read_bounded_worker_output', 'emit_report'],
  forbiddenActions: [
    'source_write',
    'git_mutation',
    'terminal_input',
    'worker_stop',
    'task_mutation',
    'delivery_acknowledgement',
    'gate_resolution',
  ],
  outputContract: 'execution-bottleneck-inspection-report',
};
assert.equal(
  validateInspectionRequest(inspectionRequest),
  true,
  JSON.stringify(validateInspectionRequest.errors, null, 2),
);

const inspectionReport = {
  schemaVersion: 'execution-bottleneck-inspection-report/v1',
  requestRef: 'inspection:fixture',
  inspectedAt: '2026-08-12T04:48:00Z',
  snapshotDigest: digest,
  assignmentRef: 'assignment:fixture',
  taskRef: 'task:fixture',
  dispatchRef: 'dispatch:fixture',
  progressFingerprint: 'worker.startup.no_progress',
  classification: 'stalled',
  evidenceQuality: 'bounded',
  evidenceRefs: ['observation:worker-read'],
  reasonCodes: ['worker.startup.mcp_initialization_no_progress'],
  missingFacts: [],
  recommendation: 'replan',
  interventionOwnerRef: 'coordinator:work-orchestration',
  prohibitedEffectsConfirmed: true,
};
assert.equal(
  validateInspectionReport(inspectionReport),
  true,
  JSON.stringify(validateInspectionReport.errors, null, 2),
);

const mutatingInspectionReport = structuredClone(inspectionReport);
mutatingInspectionReport.prohibitedEffectsConfirmed = false;
assert.equal(
  validateInspectionReport(mutatingInspectionReport),
  false,
  'inspector must confirm its no-effect boundary',
);

const booleanVersion = structuredClone(valid);
booleanVersion.schemaVersion = true;
assert.equal(validate(booleanVersion), false, 'boolean schemaVersion must be rejected');

const incompleteResolvedGate = structuredClone(valid);
delete incompleteResolvedGate.snapshot.gates[0].decisionRef;
assert.equal(validate(incompleteResolvedGate), false, 'resolved gate requires decisionRef');

const readOnlyWithClaim = structuredClone(valid);
readOnlyWithClaim.snapshot.assignments[0].access = 'read_only';
delete readOnlyWithClaim.snapshot.assignments[0].ownerRef;
assert.equal(validate(readOnlyWithClaim), false, 'read-only assignment cannot claim writes');

const grantWithoutOwnerDecision = structuredClone(valid);
grantWithoutOwnerDecision.decisionPackets[0].authorityEffect = 'grant_declared';
assert.equal(
  validate(grantWithoutOwnerDecision),
  false,
  'authority grant requires owner decision refs',
);

const actionOutsideScope = structuredClone(valid);
actionOutsideScope.decisionPackets[0].selectedAction = 'transfer_owner';
assert.equal(validate(actionOutsideScope), false, 'action must match the decision scope');

const incompleteInvalidationContract = structuredClone(valid);
incompleteInvalidationContract.decisionPackets[0].invalidationConditions = [
  'snapshot_digest_changed',
  'target_head_changed',
  'assignment_set_changed',
  'owner_changed',
];
assert.equal(
  validate(incompleteInvalidationContract),
  false,
  'all mandatory invalidation conditions are required',
);

const unsupportedAction = structuredClone(valid);
unsupportedAction.decisionPackets[0].selectedAction = 'continue';
assert.equal(validate(unsupportedAction), false, 'unused action vocabulary must be rejected');

console.log('execution supervision schemas: valid and adversarial fixtures passed');

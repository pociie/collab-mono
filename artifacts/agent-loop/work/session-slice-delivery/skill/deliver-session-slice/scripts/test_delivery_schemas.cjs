#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const Ajv2020 = require('ajv/dist/2020');

const packageRoot = path.resolve(__dirname, '../../..');
const read = name => JSON.parse(fs.readFileSync(path.join(packageRoot, 'schemas', name), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateSlice = ajv.compile(read('slice-delivery-record.schema.json'));
const validateFinal = ajv.compile(read('session-final-report.schema.json'));
const { checkDeliveryRecord } = require('./check_delivery_record.cjs');

const acceptedLayer = (layerId, parentLayerId, patternId, rule, input) => ({
  layerId,
  ...(parentLayerId ? { parentLayerId } : {}),
  patternId,
  adapterRef:
    patternId === 'generator_validator'
      ? 'delivery.generator-validator.v1'
      : 'delivery.fan-out-fan-in.v1',
  inputContributionRefs: [input],
  rule,
  decisionAuthority: `${layerId}_owner`,
  authorityEvidenceRefs: [`authority:${layerId}`],
  commitAuthority: 'delivery_owner',
  commitBoundary: parentLayerId ? 'revision' : 'slice',
  partialCompletionPolicy: 'retain_non_accepted_state',
  recoveryScope: parentLayerId ? 'revision' : 'slice',
  metricSnapshotRefs: [`metric:${layerId}`],
  decisionSatisfied: true,
  result: 'accepted',
  evidenceRefs: [`evidence:${layerId}`],
  outputRef: `output:${layerId}`,
});

const validSlice = {
  sessionRef: 'session:test',
  sliceRef: 'slice:test',
  agentCompositionRef: 'composition:test',
  coordinatorMode: 'coordination_only',
  deliveryOwnerBindingRef: 'binding:integration-owner',
  patternStack: ['generator_validator', 'fan_out_fan_in'],
  adapterRefs: ['delivery.generator-validator.v1', 'delivery.fan-out-fan-in.v1'],
  aggregationLayers: [
    acceptedLayer('revision', 'fan-in', 'generator_validator', 'validator_accepts', 'change:1'),
    acceptedLayer('fan-in', undefined, 'fan_out_fan_in', 'all_required', 'output:revision'),
  ],
  contributions: [
    {
      ref: 'change:1',
      patternLayer: 'revision',
      agentBindingRef: 'binding:builder',
      kind: 'source_change',
      status: 'accepted',
      evidenceRefs: ['diff:1'],
    },
  ],
  communicationEvents: [
    {
      ref: 'communication:fan-in',
      method: 'final_synthesis',
      fromRef: 'revision_owner',
      toRef: 'fan-in_owner',
      status: 'accepted',
      evidenceRefs: ['output:fan-in'],
    },
  ],
  laneExecutions: [
    {
      laneId: 'coordinator',
      mode: 'serial-first',
      normalizedContributionKind: 'source_change',
      contributionRefs: ['change:1'],
      provenanceRefs: ['execution:coordinator'],
      status: 'completed',
    },
  ],
  executionProvenanceRefs: ['execution:coordinator'],
  recoveryEvents: [],
  aggregation: {
    rule: 'all_required',
    decisionAuthority: 'fan-in_owner',
    authorityEvidenceRefs: ['authority:fan-in'],
    decisionSatisfied: true,
    result: 'accepted',
    evidenceRefs: ['output:fan-in'],
  },
  validationRefs: ['validation:pass'],
  ownershipClaimRefs: ['claim:1'],
  stagePaths: ['owned/file.md'],
  commitPolicy: 'automatic_after_validation',
  deliveryOwner: 'delivery_owner',
  commitAuthority: 'delivery_owner',
  commitAuthorityEvidenceRefs: ['readiness:authority'],
  commitOutcome: {
    status: 'committed',
    outcomeCode: 'committed',
    intentRef: 'commit-intent:1',
    commitRefs: ['commit:1'],
    commitSet: [
      {
        commitRef: 'commit:1',
        purposeCode: 'accepted_slice_delivery',
        patternLayerId: 'fan-in',
        contributionRefs: ['change:1'],
        paths: ['owned/file.md'],
        validationRefs: ['validation:pass'],
        parentRefs: ['base:test'],
        treeDigest: 'tree:test',
        integrationState: 'integrated',
      },
    ],
    expectedBaseRef: 'base:test',
    expectedTreeDigest: 'tree:test',
  },
  lifecycleLedger: {
    externalExecutionState: 'completed',
    canonicalLifecycleState: 'completed',
    alignment: 'aligned',
    externalCompletionRefs: ['execution:coordinator'],
    canonicalLedgerReadRef: 'ledger-read:session-test:10',
    canonicalEventRefs: ['event:delivery-completed'],
    detectedMissingFactKinds: [],
    missingFactKinds: [],
    humanGate: { status: 'not_required' },
    immutableVerificationRefs: [],
    recoveryAttempt: { status: 'not_required' },
    reconciliation: {
      status: 'not_required',
      mode: 'none',
      eventEvidence: [],
      verificationClaimRefs: [],
      residualGapCodes: [],
    },
    projection: {
      status: 'fresh',
      canonicalEventOffset: 10,
      projectionRevision: 3,
      evidenceRefs: ['projection:test'],
    },
    successorFence: { status: 'not_required' },
    authorityEffect: 'none',
  },
  metricSnapshotRefs: ['metric:slice'],
  nextAction: 'completion_candidate',
};

const validCanonicalEvidence = {
  canonicalLedgerReadRef: 'ledger-read:session-test:10',
  readerBindingRef: 'binding:accepted-canonical-ledger-reader',
  receiptRef: 'receipt:ledger-read:session-test:10',
  ledgerDigest: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  latestEventOffset: 10,
  events: [
    {
      kind: 'delivery_completed',
      ref: 'event:delivery-completed',
      subjectRefs: ['slice:test'],
    },
  ],
};
const acceptedLedgerReceipts = new Map([
  [validCanonicalEvidence.receiptRef, JSON.parse(JSON.stringify(validCanonicalEvidence))],
]);
const trustedLedgerReaderVerifier = ({
  canonicalEvidence,
  expectedLedgerReadRef,
  expectedLatestEventOffset,
}) => {
  const acceptedEvidence = acceptedLedgerReceipts.get(canonicalEvidence.receiptRef);
  if (
    !acceptedEvidence ||
    JSON.stringify(acceptedEvidence) !== JSON.stringify(canonicalEvidence) ||
    expectedLedgerReadRef !== canonicalEvidence.canonicalLedgerReadRef ||
    expectedLatestEventOffset !== canonicalEvidence.latestEventOffset
  ) {
    return { status: 'rejected' };
  }
  return {
    status: 'accepted',
    readerBindingRef: canonicalEvidence.readerBindingRef,
    receiptRef: canonicalEvidence.receiptRef,
    ledgerDigest: canonicalEvidence.ledgerDigest,
    latestEventOffset: canonicalEvidence.latestEventOffset,
  };
};

if (!validateSlice(validSlice)) {
  throw new Error(`valid slice rejected: ${JSON.stringify(validateSlice.errors)}`);
}
const semanticResult = checkDeliveryRecord(validSlice, {
  canonicalEvidence: validCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (semanticResult.issues.length) {
  throw new Error(`valid slice failed semantic checks: ${JSON.stringify(semanticResult.issues)}`);
}

const missingAcceptedLedgerRead = checkDeliveryRecord(validSlice);
if (!missingAcceptedLedgerRead.issues.some(issue => issue.includes('accepted ledger read'))) {
  throw new Error('completion passed without evidence from an accepted canonical ledger read');
}

const unverifiedRawSnapshot = checkDeliveryRecord(validSlice, {
  canonicalEvidence: validCanonicalEvidence,
});
if (!unverifiedRawSnapshot.issues.some(issue => issue.includes('trusted ledger-reader verifier'))) {
  throw new Error('completion passed with an unverified local snapshot');
}

const assertedCanonicalCompletion = JSON.parse(JSON.stringify(validSlice));
assertedCanonicalCompletion.lifecycleLedger.canonicalEventRefs = [];
if (validateSlice(assertedCanonicalCompletion)) {
  throw new Error('canonical completion passed without a canonical event ref');
}

for (const field of ['externalCompletionRefs', 'canonicalEventRefs']) {
  const narrativeLifecycleRef = JSON.parse(JSON.stringify(validSlice));
  narrativeLifecycleRef.lifecycleLedger[field] = [
    'private chain of thought because this field allows it',
  ];
  if (validateSlice(narrativeLifecycleRef)) {
    throw new Error(`lifecycle accepted a free-form ${field} value`);
  }
}

const mismatchedOutcomeCode = JSON.parse(JSON.stringify(validSlice));
mismatchedOutcomeCode.commitOutcome.outcomeCode = 'validation_blocked';
if (validateSlice(mismatchedOutcomeCode)) {
  throw new Error('committed outcome accepted a mismatched closed outcome code');
}

const contradictorySlice = JSON.parse(JSON.stringify(validSlice));
contradictorySlice.aggregationLayers[0].result = 'partial';
contradictorySlice.aggregationLayers[0].decisionSatisfied = false;
if (validateSlice(contradictorySlice)) {
  throw new Error('committed slice accepted a partial inner aggregation layer');
}

const disconnectedSlice = JSON.parse(JSON.stringify(validSlice));
disconnectedSlice.aggregationLayers[1].inputContributionRefs = ['wrong-output'];
const disconnectedResult = checkDeliveryRecord(disconnectedSlice, {
  canonicalEvidence: validCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!disconnectedResult.issues.some(issue => issue.includes('does not consume output'))) {
  throw new Error('semantic checker accepted a disconnected nested layer graph');
}

const illegalNarrativeReason = JSON.parse(JSON.stringify(validSlice));
illegalNarrativeReason.commitOutcome.reason = 'private narrative';
if (validateSlice(illegalNarrativeReason)) {
  throw new Error('slice schema accepted a free-form commit Reason');
}

const illegalNarrativePurpose = JSON.parse(JSON.stringify(validSlice));
illegalNarrativePurpose.commitOutcome.commitSet[0].purpose = 'private chain-of-thought';
if (validateSlice(illegalNarrativePurpose)) {
  throw new Error('slice schema accepted a free-form commit purpose');
}

const illegalNarrativeRisk = JSON.parse(JSON.stringify(validSlice));
illegalNarrativeRisk.residualRisk = ['private chain-of-thought'];
if (validateSlice(illegalNarrativeRisk)) {
  throw new Error('slice schema accepted a free-form residual risk');
}

const unsafeDivergence = JSON.parse(JSON.stringify(validSlice));
unsafeDivergence.lifecycleLedger.canonicalLifecycleState = 'in_progress';
unsafeDivergence.lifecycleLedger.alignment = 'diverged';
unsafeDivergence.lifecycleLedger.divergenceRef = 'divergence:phase1f';
unsafeDivergence.lifecycleLedger.detectedMissingFactKinds = ['claim_release'];
unsafeDivergence.lifecycleLedger.missingFactKinds = ['claim_release'];
unsafeDivergence.lifecycleLedger.canonicalEventRefs.push('event:lifecycle-gap-detected');
unsafeDivergence.lifecycleLedger.humanGate = {
  status: 'pending',
  gateRef: 'gate:lifecycle-recovery',
};
unsafeDivergence.lifecycleLedger.reconciliation = {
  status: 'pending',
  mode: 'none',
  eventEvidence: [
    {
      kind: 'lifecycle_gap_detected',
      ref: 'event:lifecycle-gap-detected',
      subjectRefs: ['divergence:phase1f'],
    },
  ],
  verificationClaimRefs: [],
  residualGapCodes: [],
};
unsafeDivergence.lifecycleLedger.immutableVerificationRefs = [];
unsafeDivergence.lifecycleLedger.recoveryAttempt = {
  status: 'pending',
  attemptRef: 'recovery-attempt:phase1f:1',
  idempotencyKey: 'divergence:phase1f::pending::recovery-attempt:phase1f:1',
};
unsafeDivergence.lifecycleLedger.projection = {
  status: 'stale',
  evidenceRefs: ['projection:stale'],
};
unsafeDivergence.lifecycleLedger.successorFence = {
  status: 'open',
  fenceRef: 'fence:phase1g-generator',
};
if (validateSlice(unsafeDivergence)) {
  throw new Error('diverged lifecycle advanced with a committed completion candidate');
}

const pendingDivergence = JSON.parse(JSON.stringify(unsafeDivergence));
pendingDivergence.commitOutcome.status = 'reconciliation_required';
pendingDivergence.commitOutcome.outcomeCode = 'lifecycle_reconciliation_required';
pendingDivergence.nextAction = 'blocked';
pendingDivergence.communicationEvents.push({
  ref: 'communication:lifecycle-gate',
  method: 'human_decision_request',
  fromRef: 'integration_owner',
  toRef: 'human_decision_owner',
  status: 'sent',
  evidenceRefs: ['gate:lifecycle-recovery'],
});
if (!validateSlice(pendingDivergence)) {
  throw new Error(`pending divergence rejected: ${JSON.stringify(validateSlice.errors)}`);
}
const pendingDivergenceResult = checkDeliveryRecord(pendingDivergence);
if (pendingDivergenceResult.issues.length) {
  throw new Error(
    `pending divergence failed semantic checks: ${JSON.stringify(pendingDivergenceResult.issues)}`,
  );
}

const prematureRecovery = JSON.parse(JSON.stringify(pendingDivergence));
prematureRecovery.lifecycleLedger.recoveryAttempt.status = 'active';
prematureRecovery.lifecycleLedger.reconciliation.status = 'in_progress';
prematureRecovery.lifecycleLedger.reconciliation.mode = 'reconcile_existing_immutable_output';
if (validateSlice(prematureRecovery)) {
  throw new Error('pending human gate allowed recovery execution to start');
}

const missingIdempotencyKey = JSON.parse(JSON.stringify(pendingDivergence));
delete missingIdempotencyKey.lifecycleLedger.recoveryAttempt.idempotencyKey;
if (validateSlice(missingIdempotencyKey)) {
  throw new Error('recovery attempt without idempotency key was accepted');
}

const ambiguousPendingGate = JSON.parse(JSON.stringify(pendingDivergence));
ambiguousPendingGate.lifecycleLedger.humanGate.selectedAction =
  'reconcile_existing_immutable_output';
if (validateSlice(ambiguousPendingGate)) {
  throw new Error('pending human gate accepted a selected recovery action');
}

const unreleasedSuccessor = JSON.parse(JSON.stringify(validSlice));
unreleasedSuccessor.lifecycleLedger.successorFence = {
  status: 'open',
  fenceRef: 'fence:phase1g-generator',
};
if (validateSlice(unreleasedSuccessor)) {
  throw new Error('completion candidate accepted an open successor fence');
}

const reconciledSlice = JSON.parse(JSON.stringify(validSlice));
reconciledSlice.lifecycleLedger.alignment = 'reconciled';
reconciledSlice.lifecycleLedger.canonicalLedgerReadRef = 'ledger-read:session-test:12';
reconciledSlice.lifecycleLedger.divergenceRef = 'divergence:phase1f';
reconciledSlice.lifecycleLedger.detectedMissingFactKinds = [
  'claim_acquisition',
  'claim_release',
  'commit_reconciliation',
  'projection_reconciliation',
];
reconciledSlice.lifecycleLedger.humanGate = {
  status: 'resolved',
  gateRef: 'gate:lifecycle-recovery',
  decisionRef: 'decision:reconcile-existing',
  decisionOwnerRef: 'human:session-owner',
  decidedAt: '2026-08-10T04:45:58Z',
  selectedAction: 'reconcile_existing_immutable_output',
};
reconciledSlice.lifecycleLedger.immutableVerificationRefs = [
  'verification:immutable-commit-and-paths',
];
reconciledSlice.lifecycleLedger.recoveryAttempt = {
  status: 'completed',
  attemptRef: 'recovery-attempt:phase1f:1',
  idempotencyKey:
    'divergence:phase1f::reconcile_existing_immutable_output::recovery-attempt:phase1f:1',
};
reconciledSlice.lifecycleLedger.reconciliation = {
  status: 'completed',
  mode: 'reconcile_existing_immutable_output',
  eventEvidence: [
    {
      kind: 'lifecycle_gap_detected',
      ref: 'event:lifecycle-gap-detected',
      subjectRefs: ['divergence:phase1f'],
    },
    {
      kind: 'verification_claim_acquired',
      ref: 'event:verification-claim-acquired',
      subjectRefs: ['claim:current-verification'],
    },
    {
      kind: 'immutable_output_verified',
      ref: 'event:immutable-output-verified',
      subjectRefs: ['verification:immutable-commit-and-paths'],
    },
    {
      kind: 'commit_reconciled',
      ref: 'event:commit-reconciled',
      subjectRefs: ['commit:1'],
    },
    {
      kind: 'verification_claim_released',
      ref: 'event:verification-claim-released',
      subjectRefs: ['claim:current-verification'],
    },
    {
      kind: 'projection_reconciled',
      ref: 'event:projection-reconciled',
      subjectRefs: ['projection:reconciled'],
    },
  ],
  verificationClaimRefs: ['claim:current-verification'],
  residualGapCodes: ['historical_claim_acquisition_unrecorded'],
};
reconciledSlice.lifecycleLedger.projection = {
  status: 'reconciled',
  canonicalEventOffset: 12,
  projectionRevision: 4,
  evidenceRefs: ['projection:reconciled'],
};
reconciledSlice.lifecycleLedger.successorFence = {
  status: 'released',
  fenceRef: 'fence:phase1g-generator',
  releaseDecisionRef: 'decision:fresh-e4-accepted',
  releaseDecisionKind: 'fresh_independent_readiness_accepted',
};
reconciledSlice.ownershipClaimRefs = ['claim:current-verification'];
reconciledSlice.validationRefs.push('decision:fresh-e4-accepted');
reconciledSlice.lifecycleLedger.canonicalEventRefs = [
  'event:delivery-completed',
  'decision:reconcile-existing',
  ...reconciledSlice.lifecycleLedger.reconciliation.eventEvidence.map(event => event.ref),
  'decision:fresh-e4-accepted',
];
reconciledSlice.communicationEvents.push({
  ref: 'communication:lifecycle-gate',
  method: 'human_decision_request',
  fromRef: 'integration_owner',
  toRef: 'human:session-owner',
  status: 'accepted',
  evidenceRefs: ['gate:lifecycle-recovery', 'decision:reconcile-existing'],
});
const reconciledCanonicalEvidence = {
  canonicalLedgerReadRef: reconciledSlice.lifecycleLedger.canonicalLedgerReadRef,
  readerBindingRef: 'binding:accepted-canonical-ledger-reader',
  receiptRef: 'receipt:ledger-read:session-test:12',
  ledgerDigest: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  latestEventOffset: 12,
  events: [
    {
      kind: 'delivery_completed',
      ref: 'event:delivery-completed',
      subjectRefs: ['slice:test'],
    },
    {
      kind: 'human_gate_resolved',
      ref: 'decision:reconcile-existing',
      subjectRefs: [
        'gate:lifecycle-recovery',
        'human:session-owner',
        'reconcile_existing_immutable_output',
      ],
    },
    ...reconciledSlice.lifecycleLedger.reconciliation.eventEvidence,
    {
      kind: 'fresh_independent_readiness_accepted',
      ref: 'decision:fresh-e4-accepted',
      subjectRefs: ['fence:phase1g-generator'],
    },
  ],
};
acceptedLedgerReceipts.set(
  reconciledCanonicalEvidence.receiptRef,
  JSON.parse(JSON.stringify(reconciledCanonicalEvidence)),
);
if (!validateSlice(reconciledSlice)) {
  throw new Error(`reconciled slice rejected: ${JSON.stringify(validateSlice.errors)}`);
}
const reconciledResult = checkDeliveryRecord(reconciledSlice, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (reconciledResult.issues.length) {
  throw new Error(
    `reconciled slice failed semantic checks: ${JSON.stringify(reconciledResult.issues)}`,
  );
}

const missingDecisionOwner = JSON.parse(JSON.stringify(reconciledSlice));
delete missingDecisionOwner.lifecycleLedger.humanGate.decisionOwnerRef;
if (validateSlice(missingDecisionOwner)) {
  throw new Error('resolved human gate without decision owner was accepted');
}

const missingVerificationEvent = JSON.parse(JSON.stringify(reconciledSlice));
missingVerificationEvent.lifecycleLedger.reconciliation.eventEvidence =
  missingVerificationEvent.lifecycleLedger.reconciliation.eventEvidence.filter(
    event => event.kind !== 'verification_claim_released',
  );
if (validateSlice(missingVerificationEvent)) {
  throw new Error('reconciliation without current claim release was accepted');
}

const missingHistoricalGap = JSON.parse(JSON.stringify(reconciledSlice));
missingHistoricalGap.lifecycleLedger.reconciliation.residualGapCodes = [];
if (validateSlice(missingHistoricalGap)) {
  throw new Error('reconciliation erased a detected historical claim gap');
}

const missingFreshDecision = JSON.parse(JSON.stringify(reconciledSlice));
delete missingFreshDecision.lifecycleLedger.successorFence.releaseDecisionKind;
if (validateSlice(missingFreshDecision)) {
  throw new Error('reconciled successor advanced without fresh readiness acceptance');
}

const uncorrelatedHumanDecision = JSON.parse(JSON.stringify(reconciledSlice));
uncorrelatedHumanDecision.communicationEvents.at(-1).evidenceRefs = ['decision:unrelated'];
const uncorrelatedResult = checkDeliveryRecord(uncorrelatedHumanDecision, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!uncorrelatedResult.issues.some(issue => issue.includes('human_decision_request evidence'))) {
  throw new Error('semantic checker accepted uncorrelated human decision evidence');
}

const purportedHistoricalClaim = JSON.parse(JSON.stringify(reconciledSlice));
purportedHistoricalClaim.ownershipClaimRefs.push('claim:purported-historical');
const historicalClaimResult = checkDeliveryRecord(purportedHistoricalClaim, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (
  !historicalClaimResult.issues.some(issue => issue.includes('current verification claim refs'))
) {
  throw new Error('semantic checker accepted a purported historical ownership claim');
}

const duplicateReconciliationRef = JSON.parse(JSON.stringify(reconciledSlice));
duplicateReconciliationRef.lifecycleLedger.reconciliation.eventEvidence[1].ref =
  duplicateReconciliationRef.lifecycleLedger.reconciliation.eventEvidence[0].ref;
const duplicateRefResult = checkDeliveryRecord(duplicateReconciliationRef, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!duplicateRefResult.issues.some(issue => issue.includes('event refs must be unique'))) {
  throw new Error('semantic checker accepted a duplicate reconciliation event ref');
}

const alignedWithDetectedGap = JSON.parse(JSON.stringify(validSlice));
alignedWithDetectedGap.lifecycleLedger.detectedMissingFactKinds = ['claim_release'];
if (validateSlice(alignedWithDetectedGap)) {
  throw new Error('aligned lifecycle accepted a detected canonical gap');
}

const relabelledReconciliation = JSON.parse(JSON.stringify(reconciledSlice));
relabelledReconciliation.lifecycleLedger.alignment = 'aligned';
delete relabelledReconciliation.lifecycleLedger.divergenceRef;
relabelledReconciliation.lifecycleLedger.humanGate = { status: 'not_required' };
relabelledReconciliation.lifecycleLedger.immutableVerificationRefs = [];
relabelledReconciliation.lifecycleLedger.recoveryAttempt = { status: 'not_required' };
relabelledReconciliation.lifecycleLedger.reconciliation = {
  status: 'not_required',
  mode: 'none',
  eventEvidence: [],
  verificationClaimRefs: [],
  residualGapCodes: [],
};
relabelledReconciliation.lifecycleLedger.successorFence = { status: 'not_required' };
if (validateSlice(relabelledReconciliation)) {
  throw new Error('aligned relabelling erased a detected historical lifecycle gap');
}

const inventedFenceDecision = JSON.parse(JSON.stringify(reconciledSlice));
inventedFenceDecision.lifecycleLedger.successorFence.releaseDecisionRef =
  'decision:invented-fresh-e4';
const inventedFenceDecisionResult = checkDeliveryRecord(inventedFenceDecision, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (
  !inventedFenceDecisionResult.issues.some(issue =>
    issue.includes('release decision is absent from validation evidence'),
  )
) {
  throw new Error('semantic checker accepted an unverified fence release decision');
}

const coordinatedInventedFenceDecision = JSON.parse(JSON.stringify(reconciledSlice));
coordinatedInventedFenceDecision.lifecycleLedger.successorFence.releaseDecisionRef =
  'decision:invented-fresh-e4';
coordinatedInventedFenceDecision.validationRefs.push('decision:invented-fresh-e4');
coordinatedInventedFenceDecision.lifecycleLedger.canonicalEventRefs =
  coordinatedInventedFenceDecision.lifecycleLedger.canonicalEventRefs.map(ref =>
    ref === 'decision:fresh-e4-accepted' ? 'decision:invented-fresh-e4' : ref,
  );
const coordinatedInventedFenceDecisionResult = checkDeliveryRecord(
  coordinatedInventedFenceDecision,
  {
    canonicalEvidence: reconciledCanonicalEvidence,
    canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
  },
);
if (
  !coordinatedInventedFenceDecisionResult.issues.some(issue =>
    issue.includes('accepted canonical readiness evidence'),
  )
) {
  throw new Error('delivery checker accepted coordinated invented fence evidence');
}

const unrelatedDecisionOwner = JSON.parse(JSON.stringify(reconciledSlice));
unrelatedDecisionOwner.lifecycleLedger.humanGate.decisionOwnerRef = 'human:unrelated-owner';
const unrelatedDecisionOwnerResult = checkDeliveryRecord(unrelatedDecisionOwner, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (
  !unrelatedDecisionOwnerResult.issues.some(issue =>
    issue.includes('human_decision_request evidence'),
  )
) {
  throw new Error('semantic checker accepted an unrelated human decision owner');
}

const coordinatedUnrelatedDecisionOwner = JSON.parse(JSON.stringify(reconciledSlice));
coordinatedUnrelatedDecisionOwner.lifecycleLedger.humanGate.decisionOwnerRef =
  'human:unrelated-owner';
coordinatedUnrelatedDecisionOwner.communicationEvents.at(-1).toRef = 'human:unrelated-owner';
const coordinatedUnrelatedDecisionOwnerResult = checkDeliveryRecord(
  coordinatedUnrelatedDecisionOwner,
  {
    canonicalEvidence: reconciledCanonicalEvidence,
    canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
  },
);
if (
  !coordinatedUnrelatedDecisionOwnerResult.issues.some(issue =>
    issue.includes('accepted canonical gate evidence'),
  )
) {
  throw new Error('delivery checker accepted a coordinated unrelated decision owner');
}

const mismatchedLedgerRead = JSON.parse(JSON.stringify(validCanonicalEvidence));
mismatchedLedgerRead.canonicalLedgerReadRef = 'ledger-read:unrelated';
const mismatchedLedgerReadResult = checkDeliveryRecord(validSlice, {
  canonicalEvidence: mismatchedLedgerRead,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (
  !mismatchedLedgerReadResult.issues.some(issue => issue.includes('trusted ledger-reader verifier'))
) {
  throw new Error('delivery checker accepted evidence from an unrelated ledger read');
}

const forgedCanonicalRecord = JSON.parse(JSON.stringify(validSlice));
forgedCanonicalRecord.lifecycleLedger.canonicalLedgerReadRef = 'ledger-read:forged-local';
forgedCanonicalRecord.lifecycleLedger.canonicalEventRefs = ['event:forged-completion'];
const forgedCanonicalEvidence = {
  canonicalLedgerReadRef: 'ledger-read:forged-local',
  readerBindingRef: 'binding:forged-reader',
  receiptRef: 'receipt:forged-reader',
  ledgerDigest: 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
  latestEventOffset: 10,
  events: [
    {
      kind: 'delivery_completed',
      ref: 'event:forged-completion',
      subjectRefs: ['slice:test'],
    },
  ],
};
const forgedCanonicalResult = checkDeliveryRecord(forgedCanonicalRecord, {
  canonicalEvidence: forgedCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!forgedCanonicalResult.issues.some(issue => issue.includes('trusted ledger-reader verifier'))) {
  throw new Error('delivery checker accepted a forged local canonical snapshot');
}

const unboundRecoveryAttempt = JSON.parse(JSON.stringify(reconciledSlice));
unboundRecoveryAttempt.lifecycleLedger.recoveryAttempt.idempotencyKey = 'attempt:unbound';
const unboundRecoveryAttemptResult = checkDeliveryRecord(unboundRecoveryAttempt, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (
  !unboundRecoveryAttemptResult.issues.some(issue => issue.includes('idempotency key is not bound'))
) {
  throw new Error('semantic checker accepted an unbound recovery idempotency key');
}

const releaseBeforeAcquire = JSON.parse(JSON.stringify(reconciledSlice));
[
  releaseBeforeAcquire.lifecycleLedger.reconciliation.eventEvidence[1],
  releaseBeforeAcquire.lifecycleLedger.reconciliation.eventEvidence[4],
] = [
  releaseBeforeAcquire.lifecycleLedger.reconciliation.eventEvidence[4],
  releaseBeforeAcquire.lifecycleLedger.reconciliation.eventEvidence[1],
];
const releaseBeforeAcquireResult = checkDeliveryRecord(releaseBeforeAcquire, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!releaseBeforeAcquireResult.issues.some(issue => issue.includes('event order is invalid'))) {
  throw new Error('semantic checker accepted claim release before acquisition');
}

const duplicateReconciliationKind = JSON.parse(JSON.stringify(reconciledSlice));
duplicateReconciliationKind.lifecycleLedger.reconciliation.eventEvidence[4].kind =
  'verification_claim_acquired';
const duplicateKindResult = checkDeliveryRecord(duplicateReconciliationKind, {
  canonicalEvidence: reconciledCanonicalEvidence,
  canonicalEvidenceVerifier: trustedLedgerReaderVerifier,
});
if (!duplicateKindResult.issues.length) {
  throw new Error('delivery checker accepted duplicate reconciliation event kinds');
}

const validFinal = {
  sessionRef: 'session:test',
  status: 'completed',
  decisionOwnerRef: 'session_owner',
  decisionEvidenceRefs: ['decision:complete'],
  sliceDeliveryRefs: ['slice:test'],
  acceptanceEvidence: [
    {
      criterionRef: 'criterion:required-output',
      result: 'passed',
      evidenceRefs: ['validation:pass'],
    },
  ],
  architectureCoverage: {
    patternIds: ['fan_out_fan_in'],
    adapterRefs: ['delivery.fan-out-fan-in.v1'],
    unresolvedPatterns: [],
  },
  executionCoverage: {
    assignmentRefs: ['assignment:coordinator'],
    agentCompositionRefs: ['composition:test'],
    agentBindingRefs: ['binding:integration-owner'],
    profileRefs: [],
    coordinatorModes: ['coordination_only'],
    communicationMethodIds: [],
    laneModeIds: ['serial-first'],
    provenanceRefs: ['execution:coordinator'],
    unresolvedExecutionRefs: [],
  },
  metricSummaries: [
    {
      metricId: 'slice_count',
      family: 'progress',
      scope: 'session',
      aggregationOperator: 'sum',
      dimensions: { status: 'completed' },
      value: 1,
      unit: 'slice',
      quality: 'exact',
      sourceRefs: ['slice:test'],
      durationKind: 'not_duration',
    },
  ],
  deliveryState: {
    commitRefs: ['commit:1'],
    unintegratedCommitRefs: [],
    uncommittedOwnedPathCount: 0,
  },
  remainingRiskCodes: [],
};

if (!validateFinal(validFinal)) {
  throw new Error(`valid final report rejected: ${JSON.stringify(validateFinal.errors)}`);
}

const contradictoryFinal = JSON.parse(JSON.stringify(validFinal));
contradictoryFinal.acceptanceEvidence[0].result = 'failed';
contradictoryFinal.architectureCoverage.unresolvedPatterns = ['unknown_mesh'];
contradictoryFinal.deliveryState.uncommittedOwnedPathCount = 99;
if (validateFinal(contradictoryFinal)) {
  throw new Error('completed report accepted failed, unresolved, uncommitted state');
}

for (const [field, value] of [
  ['remainingRisk', ['private chain-of-thought']],
  ['followUp', { owner: 'human explanation', trigger: 'because I reasoned' }],
]) {
  const narrativeFinal = JSON.parse(JSON.stringify(validFinal));
  narrativeFinal[field] = value;
  if (validateFinal(narrativeFinal)) {
    throw new Error(`final report accepted deprecated free-form field: ${field}`);
  }
}

const narrativeCriterion = JSON.parse(JSON.stringify(validFinal));
narrativeCriterion.acceptanceEvidence[0].criterion = 'private reasoning';
if (validateFinal(narrativeCriterion)) {
  throw new Error('final report accepted a free-form acceptance criterion');
}

for (const field of ['interpretation', 'recommendation']) {
  const narrativeMetric = JSON.parse(JSON.stringify(validFinal));
  narrativeMetric.metricSummaries[0][field] = 'private chain-of-thought';
  if (validateFinal(narrativeMetric)) {
    throw new Error(`final report accepted free-form metric ${field}`);
  }
}

const legalNarrativeMutations = [
  report => {
    report.sessionRef = 'private chain of thought';
  },
  report => {
    report.decisionOwnerRef = 'private chain of thought';
  },
  report => {
    report.decisionEvidenceRefs = ['private chain of thought'];
  },
  report => {
    report.sliceDeliveryRefs = ['private chain of thought'];
  },
  report => {
    report.metricSummaries[0].metricId = 'private chain of thought';
  },
  report => {
    report.metricSummaries[0].dimensions.status = 'private chain of thought';
  },
  report => {
    report.metricSummaries[0].dimensions['private dimension'] = 'completed';
  },
  report => {
    report.metricSummaries[0].value = 'private chain of thought';
  },
  report => {
    report.metricSummaries[0].unit = 'private chain of thought';
  },
  report => {
    report.metricSummaries[0].sourceRefs = ['private chain of thought'];
  },
];
for (const mutate of legalNarrativeMutations) {
  const narrativeFinal = JSON.parse(JSON.stringify(validFinal));
  mutate(narrativeFinal);
  if (validateFinal(narrativeFinal)) {
    throw new Error('final report accepted narrative content through a legal field');
  }
}

console.log('session slice delivery schema tests: OK');

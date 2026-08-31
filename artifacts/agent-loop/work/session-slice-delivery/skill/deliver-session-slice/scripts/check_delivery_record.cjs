#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const Ajv2020 = require('ajv/dist/2020');

const packageRoot = path.resolve(__dirname, '../../..');
const schema = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'schemas', 'slice-delivery-record.schema.json'), 'utf8'),
);
const canonicalEvidenceSchema = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'schemas', 'canonical-lifecycle-evidence.schema.json'),
    'utf8',
  ),
);
const registry = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'architecture-adapters.json'), 'utf8'),
);
const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
const validateCanonicalEvidence = new Ajv2020({ allErrors: true, strict: false }).compile(
  canonicalEvidenceSchema,
);

function checkDeliveryRecord(record, options = {}) {
  const issues = [];
  if (!validateSchema(record)) {
    return {
      issues: validateSchema.errors.map(
        error => `schema ${error.instancePath || '/'}: ${error.message}`,
      ),
    };
  }

  const layers = new Map();
  for (const layer of record.aggregationLayers) {
    if (layers.has(layer.layerId)) issues.push(`duplicate layerId: ${layer.layerId}`);
    layers.set(layer.layerId, layer);
    if (!record.patternStack.includes(layer.patternId)) {
      issues.push(`layer ${layer.layerId} pattern missing from patternStack: ${layer.patternId}`);
    }
    if (!record.adapterRefs.includes(layer.adapterRef)) {
      issues.push(`layer ${layer.layerId} adapter missing from adapterRefs: ${layer.adapterRef}`);
    }
    if (layer.result === 'accepted' && !layer.outputRef) {
      issues.push(`accepted layer missing outputRef: ${layer.layerId}`);
    }
  }

  const roots = [];
  for (const layer of layers.values()) {
    if (!layer.parentLayerId) {
      roots.push(layer.layerId);
      continue;
    }
    const parent = layers.get(layer.parentLayerId);
    if (!parent) {
      issues.push(`layer ${layer.layerId} has missing parent: ${layer.parentLayerId}`);
      continue;
    }
    if (layer.outputRef && !parent.inputContributionRefs.includes(layer.outputRef)) {
      issues.push(`parent ${parent.layerId} does not consume output of ${layer.layerId}`);
    }
    if (layer.result !== 'accepted' && parent.result === 'accepted') {
      issues.push(`accepted parent ${parent.layerId} masks ${layer.result} child ${layer.layerId}`);
    }
  }
  if (roots.length !== 1) issues.push(`delivery graph must have one root; found ${roots.length}`);

  for (const layer of layers.values()) {
    const seen = new Set([layer.layerId]);
    let cursor = layer;
    while (cursor.parentLayerId) {
      if (seen.has(cursor.parentLayerId)) {
        issues.push(`delivery graph cycle detected at: ${layer.layerId}`);
        break;
      }
      seen.add(cursor.parentLayerId);
      cursor = layers.get(cursor.parentLayerId) || {};
    }
  }

  const methods = new Set(record.communicationEvents.map(event => event.method));
  const rules = new Set([
    record.aggregation.rule,
    ...record.aggregationLayers.map(layer => layer.rule),
  ]);
  if (
    ['quorum', 'veto_or_quorum'].some(rule => rules.has(rule)) &&
    !methods.has('quorum_decision')
  ) {
    issues.push('quorum aggregation is missing quorum_decision communication evidence');
  }
  if (rules.has('selected_route') && !methods.has('route_mediation')) {
    issues.push('selected_route aggregation is missing route_mediation communication evidence');
  }
  if (
    ['all_required', 'supervisor_accepts', 'subtree_then_parent', 'quorum', 'veto_or_quorum'].some(
      rule => rules.has(rule),
    ) &&
    !methods.has('final_synthesis')
  ) {
    issues.push('synthesis aggregation is missing final_synthesis communication evidence');
  }

  const provenance = new Set(record.executionProvenanceRefs);
  for (const lane of record.laneExecutions) {
    const expectedKind = registry.laneModeNormalization[lane.mode];
    if (expectedKind && expectedKind !== lane.normalizedContributionKind) {
      issues.push(`lane ${lane.laneId} normalization mismatch: ${lane.mode}`);
    }
    if (lane.mode === 'context-defined' && !lane.contextModeId) {
      issues.push(`context-defined lane missing contextModeId: ${lane.laneId}`);
    }
    for (const ref of lane.provenanceRefs) {
      if (!provenance.has(ref))
        issues.push(`lane ${lane.laneId} provenance missing from slice: ${ref}`);
    }
  }

  for (const event of record.recoveryEvents) {
    if (!layers.has(event.invalidatedLayerId)) {
      issues.push(`recovery event ${event.ref} has missing invalidated layer`);
    }
    for (const layerId of event.replayedLayerIds || []) {
      if (!layers.has(layerId))
        issues.push(`recovery event ${event.ref} replays missing layer: ${layerId}`);
    }
  }

  const lifecycle = record.lifecycleLedger;
  const humanGate = lifecycle.humanGate;
  const reconciliation = lifecycle.reconciliation;
  const projection = lifecycle.projection;
  const successorFence = lifecycle.successorFence;
  const requiresCanonicalCompletionEvidence =
    lifecycle.canonicalLifecycleState === 'completed' ||
    ['completion_candidate', 'next_slice'].includes(record.nextAction);
  const canonicalEvidence = options.canonicalEvidence;
  const canonicalEvidenceVerifier = options.canonicalEvidenceVerifier;
  let acceptedCanonicalEvents = new Map();
  if (requiresCanonicalCompletionEvidence) {
    if (!canonicalEvidence) {
      issues.push('canonical completion requires evidence from an accepted ledger read');
    } else if (!validateCanonicalEvidence(canonicalEvidence)) {
      issues.push('canonical ledger evidence does not satisfy its closed schema');
    } else if (typeof canonicalEvidenceVerifier !== 'function') {
      issues.push('canonical completion requires a trusted ledger-reader verifier');
    } else {
      let verification;
      try {
        verification = canonicalEvidenceVerifier({
          canonicalEvidence,
          expectedLedgerReadRef: lifecycle.canonicalLedgerReadRef,
          expectedLatestEventOffset: projection.canonicalEventOffset,
        });
      } catch {
        verification = { status: 'rejected' };
      }
      if (
        !verification ||
        verification.status !== 'accepted' ||
        verification.readerBindingRef !== canonicalEvidence.readerBindingRef ||
        verification.receiptRef !== canonicalEvidence.receiptRef ||
        verification.ledgerDigest !== canonicalEvidence.ledgerDigest ||
        verification.latestEventOffset !== canonicalEvidence.latestEventOffset
      ) {
        issues.push('canonical evidence was not accepted by the trusted ledger-reader verifier');
      } else if (canonicalEvidence.latestEventOffset !== projection.canonicalEventOffset) {
        issues.push('canonical ledger evidence is not at the projected canonical event offset');
      } else {
        if (canonicalEvidence.canonicalLedgerReadRef !== lifecycle.canonicalLedgerReadRef) {
          issues.push('canonical ledger evidence read ref does not match the lifecycle record');
        }
        acceptedCanonicalEvents = new Map(
          canonicalEvidence.events.map(event => [event.ref, event]),
        );
        if (acceptedCanonicalEvents.size !== canonicalEvidence.events.length) {
          issues.push('canonical ledger evidence event refs must be unique');
        }
        for (const eventRef of lifecycle.canonicalEventRefs) {
          if (!acceptedCanonicalEvents.has(eventRef)) {
            issues.push(
              `canonical event was not returned by the accepted ledger read: ${eventRef}`,
            );
          }
        }
        const completionSubjects = new Set([
          record.sliceRef,
          ...(record.commitOutcome.commitRefs || []),
        ]);
        const hasAcceptedCompletionEvent = [...acceptedCanonicalEvents.values()].some(
          event =>
            ['delivery_completed', 'commit_completed'].includes(event.kind) &&
            event.subjectRefs.some(ref => completionSubjects.has(ref)) &&
            lifecycle.canonicalEventRefs.includes(event.ref),
        );
        if (!hasAcceptedCompletionEvent) {
          issues.push('canonical completion lacks a typed accepted delivery or commit event');
        }
      }
    }
  }
  const humanDecisionEvents = record.communicationEvents.filter(
    event => event.method === 'human_decision_request',
  );
  if (
    humanGate.status === 'pending' &&
    !humanDecisionEvents.some(
      event =>
        ['sent', 'received'].includes(event.status) &&
        event.evidenceRefs.includes(humanGate.gateRef),
    )
  ) {
    issues.push('pending lifecycle human gate is missing human_decision_request evidence');
  }
  if (
    humanGate.status === 'resolved' &&
    !humanDecisionEvents.some(
      event =>
        event.status === 'accepted' &&
        event.toRef === humanGate.decisionOwnerRef &&
        event.evidenceRefs.includes(humanGate.gateRef) &&
        event.evidenceRefs.includes(humanGate.decisionRef),
    )
  ) {
    issues.push(
      'resolved lifecycle human gate is missing accepted human_decision_request evidence',
    );
  }
  if (
    lifecycle.externalExecutionState === 'completed' &&
    lifecycle.canonicalLifecycleState !== 'completed' &&
    lifecycle.alignment === 'aligned'
  ) {
    issues.push('external completion cannot align with an incomplete canonical lifecycle');
  }
  if (lifecycle.alignment === 'reconciled' && lifecycle.canonicalLifecycleState !== 'completed') {
    issues.push('reconciled alignment requires a completed canonical lifecycle');
  }
  if (
    lifecycle.alignment === 'diverged' &&
    !['reconciliation_required', 'blocked'].includes(record.commitOutcome.status)
  ) {
    issues.push('diverged lifecycle must use a reconciliation-required or blocked commit outcome');
  }
  if (humanGate.status === 'resolved' && reconciliation.mode !== humanGate.selectedAction) {
    issues.push('resolved human recovery action does not match reconciliation mode');
  }
  const detectedMissingFacts = new Set(lifecycle.detectedMissingFactKinds);
  for (const missingFact of lifecycle.missingFactKinds) {
    if (!detectedMissingFacts.has(missingFact)) {
      issues.push(`outstanding lifecycle fact was not present at detection: ${missingFact}`);
    }
  }
  const reconciliationEventRefs = reconciliation.eventEvidence.map(event => event.ref);
  if (new Set(reconciliationEventRefs).size !== reconciliationEventRefs.length) {
    issues.push('reconciliation event refs must be unique across event kinds');
  }
  const reconciliationEventKinds = reconciliation.eventEvidence.map(event => event.kind);
  if (new Set(reconciliationEventKinds).size !== reconciliationEventKinds.length) {
    issues.push('reconciliation event kinds must be unique');
  }
  const canonicalEventRefs = new Set(lifecycle.canonicalEventRefs);
  for (const eventRef of reconciliationEventRefs) {
    if (!canonicalEventRefs.has(eventRef)) {
      issues.push(`reconciliation event is absent from canonical events: ${eventRef}`);
    }
  }
  if (humanGate.status === 'resolved' && !canonicalEventRefs.has(humanGate.decisionRef)) {
    issues.push('resolved human decision is absent from canonical events');
  }
  if (humanGate.status === 'resolved' && canonicalEvidence) {
    const acceptedDecision = acceptedCanonicalEvents.get(humanGate.decisionRef);
    const expectedDecisionSubjects = [
      humanGate.gateRef,
      humanGate.decisionOwnerRef,
      humanGate.selectedAction,
    ];
    if (
      !acceptedDecision ||
      acceptedDecision.kind !== 'human_gate_resolved' ||
      !expectedDecisionSubjects.every(ref => acceptedDecision.subjectRefs.includes(ref))
    ) {
      issues.push('resolved human decision is not bound to accepted canonical gate evidence');
    }
  }
  if (canonicalEvidence) {
    for (const event of reconciliation.eventEvidence) {
      const acceptedEvent = acceptedCanonicalEvents.get(event.ref);
      if (
        !acceptedEvent ||
        acceptedEvent.kind !== event.kind ||
        !event.subjectRefs.every(ref => acceptedEvent.subjectRefs.includes(ref))
      ) {
        issues.push(
          `reconciliation event does not match accepted canonical evidence: ${event.ref}`,
        );
      }
    }
  }
  if (lifecycle.recoveryAttempt.status !== 'not_required') {
    const action = humanGate.selectedAction || 'pending';
    const expectedIdempotencyKey = [
      lifecycle.divergenceRef,
      action,
      lifecycle.recoveryAttempt.attemptRef,
    ].join('::');
    if (lifecycle.recoveryAttempt.idempotencyKey !== expectedIdempotencyKey) {
      issues.push('recovery idempotency key is not bound to divergence, action, and attempt');
    }
  }
  if (
    reconciliation.status === 'completed' &&
    reconciliation.mode === 'reconcile_existing_immutable_output'
  ) {
    const verificationClaims = [...reconciliation.verificationClaimRefs].sort();
    const ownershipClaims = [...record.ownershipClaimRefs].sort();
    if (JSON.stringify(verificationClaims) !== JSON.stringify(ownershipClaims)) {
      issues.push('reconciled ownership refs must equal current verification claim refs');
    }
    if (!lifecycle.immutableVerificationRefs.length) {
      issues.push('immutable-output reconciliation requires verification evidence');
    }
    const expectedKinds = [
      'lifecycle_gap_detected',
      'verification_claim_acquired',
      'immutable_output_verified',
      reconciliationEventKinds.includes('commit_reconciled')
        ? 'commit_reconciled'
        : 'delivery_reconciled',
      'verification_claim_released',
      'projection_reconciled',
    ];
    if (JSON.stringify(reconciliationEventKinds) !== JSON.stringify(expectedKinds)) {
      issues.push('immutable-output reconciliation event order is invalid');
    }
    const eventsByKind = new Map(reconciliation.eventEvidence.map(event => [event.kind, event]));
    const includesEvery = (actual, expected) => expected.every(ref => actual.includes(ref));
    if (
      !includesEvery(eventsByKind.get('lifecycle_gap_detected')?.subjectRefs || [], [
        lifecycle.divergenceRef,
      ])
    ) {
      issues.push('gap event is not bound to the divergence ref');
    }
    for (const kind of ['verification_claim_acquired', 'verification_claim_released']) {
      if (!includesEvery(eventsByKind.get(kind)?.subjectRefs || [], verificationClaims)) {
        issues.push(`${kind} is not bound to every current verification claim`);
      }
    }
    if (
      !includesEvery(
        eventsByKind.get('immutable_output_verified')?.subjectRefs || [],
        lifecycle.immutableVerificationRefs,
      )
    ) {
      issues.push('immutable verification event is not bound to verification evidence');
    }
    const deliveryKind = expectedKinds[3];
    if (
      !includesEvery(
        eventsByKind.get(deliveryKind)?.subjectRefs || [],
        record.commitOutcome.commitRefs || [],
      )
    ) {
      issues.push('delivery reconciliation event is not bound to the commit set');
    }
    if (
      !includesEvery(
        eventsByKind.get('projection_reconciled')?.subjectRefs || [],
        projection.evidenceRefs,
      )
    ) {
      issues.push('projection event is not bound to projection evidence');
    }
  }
  if (
    ['completion_candidate', 'next_slice'].includes(record.nextAction) &&
    !['fresh', 'reconciled'].includes(projection.status)
  ) {
    issues.push('successor or completion requires a fresh or reconciled projection');
  }
  if (
    ['completion_candidate', 'next_slice'].includes(record.nextAction) &&
    !['not_required', 'released'].includes(successorFence.status)
  ) {
    issues.push('successor or completion requires an explicitly released fence');
  }
  if (
    successorFence.status === 'released' &&
    !record.validationRefs.includes(successorFence.releaseDecisionRef)
  ) {
    issues.push('successor fence release decision is absent from validation evidence');
  }
  if (successorFence.status === 'released' && canonicalEvidence) {
    const acceptedRelease = acceptedCanonicalEvents.get(successorFence.releaseDecisionRef);
    if (
      !acceptedRelease ||
      acceptedRelease.kind !== successorFence.releaseDecisionKind ||
      !acceptedRelease.subjectRefs.includes(successorFence.fenceRef)
    ) {
      issues.push('successor fence release is not bound to accepted canonical readiness evidence');
    }
  }

  if (record.commitOutcome.status === 'committed') {
    const contributionByRef = new Map(record.contributions.map(item => [item.ref, item]));
    const stagePaths = new Set(record.stagePaths || []);
    const validationRefs = new Set(record.validationRefs);
    const commitRefs = new Set(record.commitOutcome.commitRefs || []);
    for (const commit of record.commitOutcome.commitSet || []) {
      if (!commitRefs.has(commit.commitRef))
        issues.push(`commitSet ref missing from commitRefs: ${commit.commitRef}`);
      if (commit.patternLayerId && !layers.has(commit.patternLayerId)) {
        issues.push(
          `commit ${commit.commitRef} has missing pattern layer: ${commit.patternLayerId}`,
        );
      }
      for (const ref of commit.contributionRefs) {
        const contribution = contributionByRef.get(ref);
        if (
          !contribution ||
          contribution.kind !== 'source_change' ||
          contribution.status !== 'accepted'
        ) {
          issues.push(`commit ${commit.commitRef} uses non-accepted source contribution: ${ref}`);
        }
      }
      for (const ownedPath of commit.paths) {
        if (!stagePaths.has(ownedPath))
          issues.push(`commit ${commit.commitRef} path is outside stagePaths: ${ownedPath}`);
      }
      for (const ref of commit.validationRefs) {
        if (!validationRefs.has(ref))
          issues.push(`commit ${commit.commitRef} validation is absent from slice: ${ref}`);
      }
    }
  }

  return { issues };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const evidenceFlagIndex = args.indexOf('--canonical-evidence');
  const canonicalEvidencePath = evidenceFlagIndex >= 0 ? args[evidenceFlagIndex + 1] : undefined;
  const recordPath = args.find(
    (arg, index) =>
      !arg.startsWith('--') && (evidenceFlagIndex < 0 || index !== evidenceFlagIndex + 1),
  );
  if (!recordPath) {
    console.error(
      'usage: check_delivery_record.cjs <slice-delivery-record.json> [--canonical-evidence <untrusted-structure-snapshot.json>] [--json]',
    );
    process.exit(2);
  }
  const canonicalEvidence = canonicalEvidencePath
    ? JSON.parse(fs.readFileSync(canonicalEvidencePath, 'utf8'))
    : undefined;
  const report = checkDeliveryRecord(JSON.parse(fs.readFileSync(recordPath, 'utf8')), {
    canonicalEvidence,
  });
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('# Slice Delivery Record Check\n');
    console.log(`- issues: ${report.issues.length}`);
    for (const issue of report.issues) console.log(`- ${issue}`);
  }
  process.exit(report.issues.length ? 1 : 0);
}

module.exports = { checkDeliveryRecord };

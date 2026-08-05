import { createHash } from 'node:crypto';

export function sourceCandidateWorkPacketIntegrity(packet) {
  const { integrityHash: _integrityHash, ...integrityInput } = packet;
  return `sha256:${createHash('sha256')
    .update(JSON.stringify(sortJson(integrityInput)))
    .digest('hex')}`;
}

export function assertCandidateMergeIntegrity({ workPackets, proposal, approval }) {
  assert(Array.isArray(workPackets.packets), 'Source candidate work packets must be an array.');
  assert(Array.isArray(proposal.mergePackets), 'Merge proposal packets must be an array.');
  assert(Array.isArray(proposal.excludedPackets), 'Merge excluded packets must be an array.');
  assert(
    Array.isArray(approval.approvedMergePacketIds) &&
      Array.isArray(approval.approvedPacketIntegrity) &&
      Array.isArray(approval.excludedPacketIds),
    'Merge approval must carry exact packet ids and integrity pins.',
  );
  assert(
    workPackets.id === proposal.sourceCandidateWorkPacketsId,
    'Merge proposal must reference the exact source candidate work packet artifact.',
  );
  assert(
    proposal.sourceApplyAllowed === false && proposal.writesSource === false,
    'Merge proposal must remain non-mutating and approval-gated.',
  );
  assert(
    proposal.runId === workPackets.runId &&
      proposal.sourceApprovalId === workPackets.sourceApprovalId,
    'Merge proposal must preserve the work packet run and source approval identity.',
  );
  assert(
    approval.sourceCandidateWorkPacketsId === workPackets.id,
    'Merge approval must reference the exact source candidate work packet artifact.',
  );
  assert(
    approval.runId === proposal.runId &&
      approval.sourceCandidateMergeProposalId === proposal.id &&
      approval.sourceApplyWorkPacketsId === proposal.sourceApplyWorkPacketsId &&
      approval.sourceApprovalId === proposal.sourceApprovalId,
    'Merge approval metadata must exactly reference the proposal and source approval chain.',
  );
  assert(
    approval.requiresExplicitApply === true &&
      approval.writesSource === false &&
      approval.writesSourceApplyWorkPackets === false,
    'Merge approval must require explicit apply and must not write source artifacts.',
  );
  assert(
    typeof approval.reviewer === 'string' && approval.reviewer.trim().length > 0,
    'Merge approval must identify a reviewer.',
  );
  const expectedDecisionByStatus = {
    pending: 'keep-pending',
    approved: 'approve-merge',
    rejected: 'reject',
    blocked: 'block',
  };
  assert(
    expectedDecisionByStatus[approval.status] === approval.decisionId,
    'Merge approval decision and status must form an exact allowed pair.',
  );

  const workById = new Map(workPackets.packets.map(packet => [packet.id, packet]));
  assert(
    workById.size === workPackets.packets.length,
    'Source candidate work packet ids must be unique.',
  );

  const mergeIds = proposal.mergePackets.map(packet => packet.sourceCandidateWorkPacketId);
  assert(new Set(mergeIds).size === mergeIds.length, 'Merge proposal packet ids must be unique.');
  const excludedIds = proposal.excludedPackets.map(packet => packet.sourceCandidateWorkPacketId);
  assert(
    new Set(excludedIds).size === excludedIds.length,
    'Merge proposal excluded packet ids must be unique.',
  );
  assert(
    mergeIds.every(id => !excludedIds.includes(id)),
    'Merge proposal cannot both merge and exclude the same work packet.',
  );
  assert(
    sameStringSet([...mergeIds, ...excludedIds], [...workById.keys()]),
    'Merge proposal must classify every work packet exactly once.',
  );
  for (const proposed of proposal.mergePackets) {
    const work = workById.get(proposed.sourceCandidateWorkPacketId);
    assert(
      work,
      `Merge proposal references a missing work packet: ${proposed.sourceCandidateWorkPacketId}`,
    );
    assert(
      work.status === 'ready-for-approval',
      `Merge proposal references a non-ready work packet: ${work.id}`,
    );
    const integrityHash = sourceCandidateWorkPacketIntegrity(work);
    assert(work.integrityHash === integrityHash, `Work packet integrity hash mismatch: ${work.id}`);
    assert(
      proposed.sourceCandidateWorkPacketIntegrityHash === integrityHash,
      `Merge proposal integrity pin mismatch: ${work.id}`,
    );
    assert(
      stableJson(proposalProjection(work)) === stableJson(proposed),
      `Merge proposal payload drifted from its work packet: ${work.id}`,
    );
  }
  for (const excluded of proposal.excludedPackets) {
    const work = workById.get(excluded.sourceCandidateWorkPacketId);
    assert(
      work,
      `Merge proposal excludes a missing work packet: ${excluded.sourceCandidateWorkPacketId}`,
    );
    assert(
      work.status !== 'ready-for-approval' &&
        excluded.targetNodeId === work.targetNodeId &&
        excluded.status === work.status &&
        stableJson(excluded.candidateOperationIds) === stableJson(work.candidateOperationIds),
      `Merge excluded packet drifted from its work packet: ${work.id}`,
    );
  }
  assert(
    sameStringSet(approval.excludedPacketIds, excludedIds),
    'Merge approval excluded packet ids must exactly match the proposal.',
  );

  if (approval.status === 'approved') {
    assert(
      sameStringSet(approval.approvedMergePacketIds, mergeIds),
      'Approved merge packet ids must exactly match the proposal.',
    );
    const approvedPins = new Map(
      approval.approvedPacketIntegrity.map(pin => [
        pin.sourceCandidateWorkPacketId,
        pin.integrityHash,
      ]),
    );
    assert(
      approvedPins.size === approval.approvedPacketIntegrity.length &&
        approvedPins.size === mergeIds.length,
      'Approved packet integrity pins must be unique and complete.',
    );
    for (const proposed of proposal.mergePackets) {
      assert(
        approvedPins.get(proposed.sourceCandidateWorkPacketId) ===
          proposed.sourceCandidateWorkPacketIntegrityHash,
        `Merge approval integrity pin mismatch: ${proposed.sourceCandidateWorkPacketId}`,
      );
    }
  } else {
    assert(
      approval.approvedMergePacketIds.length === 0 && approval.approvedPacketIntegrity.length === 0,
      'A non-approved merge decision cannot carry approved packet pins.',
    );
  }
}

export function assertRegisteredSourceApplyProvenance({
  sourceApplyWorkPackets,
  workPackets,
  proposal,
  approval,
}) {
  assertCandidateMergeIntegrity({ workPackets, proposal, approval });
  assert(
    approval.status === 'approved' && approval.decisionId === 'approve-merge',
    'Registered source apply operations require an approved exact merge decision.',
  );
  const proposalByWorkPacket = new Map(
    proposal.mergePackets.map(packet => [packet.sourceCandidateWorkPacketId, packet]),
  );

  for (const packet of sourceApplyWorkPackets.packets) {
    const registeredOperations = packet.sourceOperations.filter(isRegisteredOperation);
    const provenance = packet.sourceCandidateMergeProvenance ?? [];
    if (registeredOperations.length === 0) {
      assert(
        provenance.length === 0,
        `Source apply packet carries orphaned component recipe provenance: ${packet.id}`,
      );
      continue;
    }
    assert(
      provenance.length === registeredOperations.length,
      `Registered source operations require one exact merge provenance entry each: ${packet.id}`,
    );
    const provenanceKeys = provenance.map(provenanceKey);
    assert(
      new Set(provenanceKeys).size === provenanceKeys.length,
      `Registered source merge provenance entries must be unique: ${packet.id}`,
    );

    for (const operation of registeredOperations) {
      const matches = provenance.filter(
        entry =>
          entry.operationKind === operation.kind &&
          entry.adapterId === operation.adapterId &&
          entry.targetFile === operation.targetFile &&
          entry.operationHash === operation.operationHash,
      );
      assert(
        matches.length === 1,
        `Registered source operation is detached from exact merge provenance: ${packet.id} ${operation.targetFile}`,
      );
      const entry = matches[0];
      const work = workPackets.packets.find(
        candidate => candidate.id === entry.sourceCandidateWorkPacketId,
      );
      const proposed = proposalByWorkPacket.get(entry.sourceCandidateWorkPacketId);
      assert(
        work &&
          proposed &&
          entry.sourceCandidateWorkPacketIntegrityHash === work.integrityHash &&
          entry.sourceCandidateMergeProposalId === proposal.id &&
          entry.sourceCandidateMergeApprovalId === approval.id,
        `Registered source merge provenance references stale approval artifacts: ${packet.id}`,
      );
      assert(
        proposed.sourceOperations.some(
          proposedOperation =>
            isRegisteredOperation(proposedOperation) &&
            stableJson(proposedOperation) === stableJson(operation),
        ),
        `Registered source operation drifted after merge approval: ${packet.id} ${operation.targetFile}`,
      );
    }

    for (const entry of provenance) {
      assert(
        registeredOperations.some(
          operation =>
            entry.operationKind === operation.kind &&
            entry.adapterId === operation.adapterId &&
            entry.targetFile === operation.targetFile &&
            entry.operationHash === operation.operationHash,
        ),
        `Registered source merge provenance has no matching operation: ${packet.id}`,
      );
    }
  }
}

export function registeredSourceMergeProvenance({
  operation,
  sourceCandidateWorkPacketId,
  sourceCandidateWorkPacketIntegrityHash,
  sourceCandidateMergeProposalId,
  sourceCandidateMergeApprovalId,
}) {
  assert(isRegisteredOperation(operation), 'Merge provenance requires a registered operation.');
  return {
    operationKind: operation.kind,
    adapterId: operation.adapterId,
    targetFile: operation.targetFile,
    operationHash: operation.operationHash,
    sourceCandidateWorkPacketId,
    sourceCandidateWorkPacketIntegrityHash,
    sourceCandidateMergeProposalId,
    sourceCandidateMergeApprovalId,
  };
}

function proposalProjection(packet) {
  return {
    sourceCandidateWorkPacketId: packet.id,
    targetNodeId: packet.targetNodeId,
    sourceAdapter: packet.sourceAdapter,
    writeScopes: packet.writeScopes,
    sourceOperations: packet.sourceOperations,
    requiredApprovalModes: packet.requiredApprovalModes,
    dynamicDataPolicy: packet.dynamicDataPolicy,
    sourceCandidateWorkPacketIntegrityHash: packet.integrityHash,
  };
}

function isRegisteredOperation(operation) {
  return operation?.kind === 'set-registered-component-recipe-default';
}

function provenanceKey(entry) {
  return [
    entry.operationKind,
    entry.adapterId,
    entry.targetFile,
    entry.operationHash,
    entry.sourceCandidateWorkPacketId,
  ].join('\u0000');
}

function sameStringSet(left, right) {
  return (
    Array.isArray(left) &&
    left.length === right.length &&
    new Set(left).size === left.length &&
    left.every(value => right.includes(value))
  );
}

function stableJson(value) {
  return JSON.stringify(sortJson(value));
}

function sortJson(value) {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

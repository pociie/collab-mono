import { describe, expect, it } from 'vitest';
import type {
  SourceCandidateMergeApproval,
  SourceCandidateMergeProposalExport,
} from './app-adapter.js';
import { sourceCandidateMergeApproved } from './agent-runtime-observer-adapter.js';

const HASH = `sha256:${'a'.repeat(64)}` as const;

describe('source candidate merge approval preflight', () => {
  it('accepts only an exact non-mutating approval projection', () => {
    const { proposal, approval } = chain();
    expect(sourceCandidateMergeApproved(proposal, approval)).toBe(true);
  });

  it.each([
    ['decisionId', 'reject'],
    ['requiresExplicitApply', false],
    ['writesSource', true],
    ['writesSourceApplyWorkPackets', true],
    ['sourceApprovalId', 'other'],
    ['sourceApplyWorkPacketsId', 'other'],
    ['runId', 'other'],
  ] as const)('rejects unsafe approval metadata %s', (field, value) => {
    const { proposal, approval } = chain();
    Object.assign(approval, { [field]: value });
    expect(sourceCandidateMergeApproved(proposal, approval)).toBe(false);
  });

  it('rejects duplicate, missing, or extra packet pins', () => {
    const duplicate = chain();
    duplicate.approval.approvedPacketIntegrity.push({
      sourceCandidateWorkPacketId: 'work-a',
      integrityHash: HASH,
    });
    expect(sourceCandidateMergeApproved(duplicate.proposal, duplicate.approval)).toBe(false);

    const extraExcluded = chain();
    extraExcluded.approval.excludedPacketIds.push('work-b');
    expect(sourceCandidateMergeApproved(extraExcluded.proposal, extraExcluded.approval)).toBe(
      false,
    );
  });
});

function chain(): {
  proposal: SourceCandidateMergeProposalExport;
  approval: SourceCandidateMergeApproval;
} {
  const proposal: SourceCandidateMergeProposalExport = {
    schemaVersion: 'design-editor/source-candidate-merge-proposal/v1',
    id: 'proposal-a',
    appId: 'agent-runtime-observer',
    runId: 'run-a',
    generatedAt: '2026-07-27T00:00:00.000Z',
    sourceCandidateWorkPacketsId: 'work-packets-a',
    sourceApplyWorkPacketsId: 'source-apply-work-packets-a',
    sourceApprovalId: 'source-approval-a',
    proposalStatus: 'draft',
    sourceApplyAllowed: false,
    writesSource: false,
    mergePackets: [
      {
        sourceCandidateWorkPacketId: 'work-a',
        targetNodeId: 'node-a',
        sourceAdapter: 'css-variable',
        writeScopes: ['styles.css'],
        sourceOperations: [{ variable: '--surface', value: '#111', targetFile: 'styles.css' }],
        requiredApprovalModes: ['apply'],
        dynamicDataPolicy: 'preserve-runtime-values',
        sourceCandidateWorkPacketIntegrityHash: HASH,
      },
    ],
    excludedPackets: [],
    summary: {
      readyPacketCount: 1,
      excludedPacketCount: 0,
      sourceOperationCount: 1,
      targetWriteScopeCount: 1,
    },
    assertions: {
      proposalDoesNotWriteSource: true,
      proposalDoesNotMutateSourceApplyWorkPackets: true,
      onlyReadyPacketsProposed: true,
      blockedPacketsExcluded: true,
      allProposedPacketsPreserveDynamicData: true,
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [],
  };
  const approval: SourceCandidateMergeApproval = {
    schemaVersion: 'design-editor/source-candidate-merge-approval/v1',
    id: 'approval-a',
    runId: 'run-a',
    generatedAt: '2026-07-27T00:00:00.000Z',
    sourceCandidateMergeProposalId: proposal.id,
    sourceCandidateWorkPacketsId: proposal.sourceCandidateWorkPacketsId,
    sourceApplyWorkPacketsId: proposal.sourceApplyWorkPacketsId,
    sourceApprovalId: proposal.sourceApprovalId,
    decisionId: 'approve-merge',
    status: 'approved',
    approvedMergePacketIds: ['work-a'],
    approvedPacketIntegrity: [{ sourceCandidateWorkPacketId: 'work-a', integrityHash: HASH }],
    excludedPacketIds: [],
    reviewer: 'coordinator',
    requiresExplicitApply: true,
    writesSource: false,
    writesSourceApplyWorkPackets: false,
    assertions: {
      referencesMergeProposal: true,
      referencesSourceApplyWorkPackets: true,
      approvalDoesNotWriteSource: true,
      approvalDoesNotMutateSourceApplyWorkPackets: true,
      blockedPacketsExcluded: true,
      onlyReadyPacketsApproved: true,
      explicitApplyRequired: true,
      dynamicDataPreserved: true,
    },
    notes: [],
  };
  return { proposal, approval };
}

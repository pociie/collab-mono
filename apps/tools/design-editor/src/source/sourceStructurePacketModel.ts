import type { SourceStructureMap } from './sourceStructureMapModel';
import type { StructuralProposalReview } from './structuralProposalReviewModel';

export type SourceStructurePacketRecord = {
  candidateId: string;
  nodeId: string;
  targetSelector: string;
  targetFile: string;
  requestedChange?: string;
  proposalStatus: 'blocked';
  sourceAnchorStatus: 'found' | 'partial' | 'missing';
  anchorConfidence: 'high' | 'medium' | 'low';
  requiredDecision: 'source-structure-mapping-required' | 'coordinator-approval-required';
  recommendedNextPacket: 'source-structure-approval';
  sourceOperations: [];
  reason: string;
};

export type SourceStructurePacket = {
  schemaVersion: 'design-editor/source-structure-packet/v1';
  id: string;
  runId: string;
  generatedAt: string;
  status: 'requires-coordinator-approval';
  sourceApplyAllowed: false;
  writesSource: false;
  proposalReviewId: string;
  sourceStructureMapId: string;
  records: SourceStructurePacketRecord[];
  summary: {
    recordCount: number;
    highConfidenceCount: number;
    mediumConfidenceCount: number;
    lowConfidenceCount: number;
    sourceOperationCount: 0;
  };
  decisionBoundary: {
    requiredCoordinatorAction: 'map-accepted-structure-to-source-operations';
    allowedNextActions: Array<
      | 'approve-source-structure-mapping'
      | 'defer-source-structure-mapping'
      | 'reject-source-structure-mapping'
    >;
    blockedActions: Array<
      'write-source' | 'mutate-source-apply-work' | 'auto-approve-preview-structure'
    >;
  };
  assertions: {
    proposalReviewReferenced: boolean;
    sourceStructureMapReferenced: boolean;
    allRecordsRequireCoordinatorDecision: boolean;
    allRecordsHaveAnchorEvidence: boolean;
    noSourceOperationsExposed: boolean;
    sourceApplyRemainsApprovalGated: true;
  };
  notes: string[];
};

export function sourceStructurePacketFromReview(
  proposalReview: StructuralProposalReview,
  sourceStructureMap: SourceStructureMap,
  options: { generatedAt: string; id?: string },
): SourceStructurePacket {
  const records = proposalReview.proposals.map(proposal => {
    const mapEntry = sourceStructureMap.entries.find(
      entry => entry.candidateId === proposal.candidateId,
    );
    const sourceAnchorStatus = mapEntry?.sourceAnchorStatus ?? 'missing';
    const anchorConfidence = confidenceFromAnchorStatus(sourceAnchorStatus);

    return {
      candidateId: proposal.candidateId,
      nodeId: proposal.nodeId,
      targetSelector: proposal.targetSelector,
      targetFile: proposal.targetFile ?? mapEntry?.targetFile ?? '',
      requestedChange: proposal.value,
      proposalStatus: proposal.status,
      sourceAnchorStatus,
      anchorConfidence,
      requiredDecision: proposal.requiredDecision,
      recommendedNextPacket: 'source-structure-approval' as const,
      sourceOperations: [] as [],
      reason: mapEntry
        ? `${proposal.reason} Anchor status: ${sourceAnchorStatus}.`
        : `${proposal.reason} Source structure map entry is missing.`,
    };
  });

  return {
    schemaVersion: 'design-editor/source-structure-packet/v1',
    id: options.id ?? `source-structure-packet-${proposalReview.runId}`,
    runId: proposalReview.runId,
    generatedAt: options.generatedAt,
    status: 'requires-coordinator-approval',
    sourceApplyAllowed: false,
    writesSource: false,
    proposalReviewId: proposalReview.id,
    sourceStructureMapId: sourceStructureMap.id,
    records,
    summary: {
      recordCount: records.length,
      highConfidenceCount: records.filter(record => record.anchorConfidence === 'high').length,
      mediumConfidenceCount: records.filter(record => record.anchorConfidence === 'medium').length,
      lowConfidenceCount: records.filter(record => record.anchorConfidence === 'low').length,
      sourceOperationCount: 0,
    },
    decisionBoundary: {
      requiredCoordinatorAction: 'map-accepted-structure-to-source-operations',
      allowedNextActions: [
        'approve-source-structure-mapping',
        'defer-source-structure-mapping',
        'reject-source-structure-mapping',
      ],
      blockedActions: [
        'write-source',
        'mutate-source-apply-work',
        'auto-approve-preview-structure',
      ],
    },
    assertions: {
      proposalReviewReferenced: proposalReview.runId === sourceStructureMap.runId,
      sourceStructureMapReferenced: sourceStructureMap.entries.length >= records.length,
      allRecordsRequireCoordinatorDecision: records.every(
        record =>
          record.requiredDecision === 'source-structure-mapping-required' ||
          record.requiredDecision === 'coordinator-approval-required',
      ),
      allRecordsHaveAnchorEvidence: records.every(
        record => record.sourceAnchorStatus !== 'missing',
      ),
      noSourceOperationsExposed: records.every(record => record.sourceOperations.length === 0),
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [
      'Source structure packets combine structural proposal intent with read-only source anchor evidence.',
      'The packet is a coordinator decision input and does not approve or generate source operations.',
      'Concrete React/source operations require a later explicit source-structure approval packet with a revert plan.',
    ],
  };
}

function confidenceFromAnchorStatus(
  status: SourceStructurePacketRecord['sourceAnchorStatus'],
): SourceStructurePacketRecord['anchorConfidence'] {
  if (status === 'found') return 'high';
  if (status === 'partial') return 'medium';
  return 'low';
}

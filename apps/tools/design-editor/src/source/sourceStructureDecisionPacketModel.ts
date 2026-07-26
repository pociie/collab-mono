import type { SourceStructurePacket } from './sourceStructurePacketModel';

export type SourceStructureDecisionId =
  | 'approve-source-structure-mapping'
  | 'defer-source-structure-mapping'
  | 'reject-source-structure-mapping';

export type SourceStructureDecision = {
  id: SourceStructureDecisionId;
  label: string;
  allowed: boolean;
  resultingStatus: 'approved-for-operation-planning' | 'deferred' | 'rejected';
  resultingNextPacket:
    | 'source-structure-operation-plan'
    | 'source-structure-evidence-task'
    | 'none';
  requiresManualCoordinatorAction: true;
  writesSource: false;
  mutatesSourceApplyWork: false;
  createsSourceOperations: false;
  reason: string;
  reviewArtifacts: string[];
};

export type SourceStructureDecisionPacket = {
  schemaVersion: 'design-editor/source-structure-decision-packet/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructurePacketId: string;
  packetStatus: 'ready-for-manual-decision' | 'blocked-missing-anchor-evidence';
  recommendedDecision: 'manual-review-required' | 'defer-until-anchor-evidence-passes';
  availableDecisions: SourceStructureDecision[];
  assertions: {
    referencesSourceStructurePacket: boolean;
    sourceStructureEvidencePassed: boolean;
    decisionPacketDoesNotWriteSource: boolean;
    decisionPacketDoesNotMutateSourceApplyWork: boolean;
    approvedDecisionDoesNotCreateSourceOperations: boolean;
    approvedDecisionRequiresManualCoordinatorAction: boolean;
  };
  notes: string[];
};

export function sourceStructureDecisionPacketFromSourceStructurePacket(
  packet: SourceStructurePacket,
  options: { generatedAt: string; id?: string; reviewArtifacts?: string[] },
): SourceStructureDecisionPacket {
  const sourceStructureEvidencePassed =
    packet.assertions.allRecordsHaveAnchorEvidence &&
    packet.assertions.noSourceOperationsExposed &&
    packet.assertions.sourceApplyRemainsApprovalGated;
  const packetStatus = sourceStructureEvidencePassed
    ? 'ready-for-manual-decision'
    : 'blocked-missing-anchor-evidence';
  const recommendedDecision = sourceStructureEvidencePassed
    ? 'manual-review-required'
    : 'defer-until-anchor-evidence-passes';
  const reviewArtifacts = options.reviewArtifacts ?? [
    `resources/artifacts/design-editor/runs/${packet.runId}/source-structure-packet.json`,
    `resources/artifacts/design-editor/runs/${packet.runId}/source-structure-map.json`,
    `resources/artifacts/design-editor/runs/${packet.runId}/structural-proposal-review-smoke.json`,
  ];
  const availableDecisions: SourceStructureDecision[] = [
    {
      id: 'approve-source-structure-mapping',
      label: 'Approve mapping for operation planning',
      allowed: sourceStructureEvidencePassed,
      resultingStatus: 'approved-for-operation-planning',
      resultingNextPacket: 'source-structure-operation-plan',
      requiresManualCoordinatorAction: true,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceOperations: false,
      reason: sourceStructureEvidencePassed
        ? 'Coordinator may approve the mapping evidence so a later packet can draft concrete React/source operations and a revert plan.'
        : 'Anchor evidence is not strong enough to open source operation planning.',
      reviewArtifacts,
    },
    {
      id: 'defer-source-structure-mapping',
      label: 'Defer for more anchor evidence',
      allowed: true,
      resultingStatus: 'deferred',
      resultingNextPacket: 'source-structure-evidence-task',
      requiresManualCoordinatorAction: true,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceOperations: false,
      reason: 'Keeps the structural request open while more selector/source evidence is collected.',
      reviewArtifacts,
    },
    {
      id: 'reject-source-structure-mapping',
      label: 'Reject structure mapping',
      allowed: true,
      resultingStatus: 'rejected',
      resultingNextPacket: 'none',
      requiresManualCoordinatorAction: true,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceOperations: false,
      reason:
        'Closes this structural mapping request without writing source or generating source operations.',
      reviewArtifacts,
    },
  ];

  return {
    schemaVersion: 'design-editor/source-structure-decision-packet/v1',
    id: options.id ?? `source-structure-decision-packet-${packet.runId}`,
    runId: packet.runId,
    generatedAt: options.generatedAt,
    sourceStructurePacketId: packet.id,
    packetStatus,
    recommendedDecision,
    availableDecisions,
    assertions: {
      referencesSourceStructurePacket:
        packet.schemaVersion === 'design-editor/source-structure-packet/v1',
      sourceStructureEvidencePassed,
      decisionPacketDoesNotWriteSource: availableDecisions.every(
        decision => decision.writesSource === false,
      ),
      decisionPacketDoesNotMutateSourceApplyWork: availableDecisions.every(
        decision => decision.mutatesSourceApplyWork === false,
      ),
      approvedDecisionDoesNotCreateSourceOperations: availableDecisions
        .filter(decision => decision.resultingStatus === 'approved-for-operation-planning')
        .every(decision => decision.createsSourceOperations === false),
      approvedDecisionRequiresManualCoordinatorAction: availableDecisions
        .filter(decision => decision.resultingStatus === 'approved-for-operation-planning')
        .every(decision => decision.requiresManualCoordinatorAction),
    },
    notes: [
      'This decision packet records coordinator choices for source structure mapping only.',
      'Approving the mapping opens a later operation-plan packet; it does not create source operations or mutate source-apply work.',
      'Concrete React/source edits still require an explicit operation plan, revert plan, approval, and source-apply gate.',
    ],
  };
}

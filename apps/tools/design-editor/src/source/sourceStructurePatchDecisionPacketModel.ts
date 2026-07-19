import type { SourceStructurePatchProposal } from './sourceStructurePatchProposalModel';

export type SourceStructurePatchDecisionId =
  | 'approve-source-structure-patch-text'
  | 'defer-source-structure-patch-text'
  | 'reject-source-structure-patch-text';

export type SourceStructurePatchDecision = {
  id: SourceStructurePatchDecisionId;
  label: string;
  allowed: boolean;
  resultingStatus: 'approved-for-apply-planning' | 'deferred' | 'rejected';
  resultingNextPacket:
    | 'source-structure-apply-plan'
    | 'source-structure-patch-revision-task'
    | 'none';
  requiresManualCoordinatorAction: true;
  acknowledgesRuntimeExpressionImpact: boolean;
  writesSource: false;
  mutatesSourceApplyWork: false;
  createsSourceApplyPacket: false;
  reason: string;
  reviewArtifacts: string[];
};

export type SourceStructurePatchDecisionPacket = {
  schemaVersion: 'design-editor/source-structure-patch-decision-packet/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructurePatchProposalId: string;
  packetStatus: 'ready-for-manual-decision' | 'blocked-missing-exact-patch';
  recommendedDecision: 'manual-review-required' | 'defer-until-exact-patch-evidence-passes';
  availableDecisions: SourceStructurePatchDecision[];
  assertions: {
    referencesPatchProposal: boolean;
    exactPatchEvidencePassed: boolean;
    runtimeExpressionImpactRequiresAcknowledgement: boolean;
    decisionPacketDoesNotWriteSource: boolean;
    decisionPacketDoesNotMutateSourceApplyWork: boolean;
    approvedDecisionDoesNotCreateSourceApplyPacket: boolean;
    approvedDecisionRequiresManualCoordinatorAction: boolean;
  };
  notes: string[];
};

export function sourceStructurePatchDecisionPacketFromProposal(
  proposal: SourceStructurePatchProposal,
  options: { generatedAt: string; id?: string; reviewArtifacts?: string[] },
): SourceStructurePatchDecisionPacket {
  const exactPatchEvidencePassed =
    proposal.status === 'ready-for-coordinator-review' &&
    proposal.assertions.allProposalsHaveBeforeSnippet &&
    proposal.assertions.allProposalsHaveRevertSnippet &&
    proposal.assertions.allSourceSnippetsFound &&
    proposal.assertions.sourceApplyBlocked;
  const runtimeExpressionImpactRequiresAcknowledgement = proposal.proposals.some(
    item => item.requiresDynamicDataAcknowledgement,
  );
  const packetStatus = exactPatchEvidencePassed
    ? 'ready-for-manual-decision'
    : 'blocked-missing-exact-patch';
  const recommendedDecision = exactPatchEvidencePassed
    ? 'manual-review-required'
    : 'defer-until-exact-patch-evidence-passes';
  const reviewArtifacts = options.reviewArtifacts ?? [
    `resources/artifacts/design-editor/runs/${proposal.runId}/source-structure-patch-proposal.json`,
    `resources/artifacts/design-editor/runs/${proposal.runId}/source-structure-work-packets.json`,
    `resources/artifacts/design-editor/runs/${proposal.runId}/source-structure-operation-plan.json`,
  ];

  const availableDecisions: SourceStructurePatchDecision[] = [
    {
      id: 'approve-source-structure-patch-text',
      label: 'Approve exact patch text for apply planning',
      allowed: exactPatchEvidencePassed,
      resultingStatus: 'approved-for-apply-planning',
      resultingNextPacket: 'source-structure-apply-plan',
      requiresManualCoordinatorAction: true,
      acknowledgesRuntimeExpressionImpact: runtimeExpressionImpactRequiresAcknowledgement,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
      reason: exactPatchEvidencePassed
        ? 'Coordinator may approve exact patch text so a later packet can plan apply/revert commands with explicit approval gates.'
        : 'Exact patch and revert snippet evidence is not strong enough to open apply planning.',
      reviewArtifacts,
    },
    {
      id: 'defer-source-structure-patch-text',
      label: 'Defer for patch revision',
      allowed: true,
      resultingStatus: 'deferred',
      resultingNextPacket: 'source-structure-patch-revision-task',
      requiresManualCoordinatorAction: true,
      acknowledgesRuntimeExpressionImpact: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
      reason:
        'Keeps the structural patch proposal open while exact patch text, runtime-expression impact, or revert evidence is revised.',
      reviewArtifacts,
    },
    {
      id: 'reject-source-structure-patch-text',
      label: 'Reject exact patch text',
      allowed: true,
      resultingStatus: 'rejected',
      resultingNextPacket: 'none',
      requiresManualCoordinatorAction: true,
      acknowledgesRuntimeExpressionImpact: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
      reason:
        'Closes this structural patch proposal without writing source or creating source apply packets.',
      reviewArtifacts,
    },
  ];

  return {
    schemaVersion: 'design-editor/source-structure-patch-decision-packet/v1',
    id: options.id ?? `source-structure-patch-decision-packet-${proposal.runId}`,
    runId: proposal.runId,
    generatedAt: options.generatedAt,
    sourceStructurePatchProposalId: proposal.id,
    packetStatus,
    recommendedDecision,
    availableDecisions,
    assertions: {
      referencesPatchProposal:
        proposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
      exactPatchEvidencePassed,
      runtimeExpressionImpactRequiresAcknowledgement,
      decisionPacketDoesNotWriteSource: availableDecisions.every(
        decision => decision.writesSource === false,
      ),
      decisionPacketDoesNotMutateSourceApplyWork: availableDecisions.every(
        decision => decision.mutatesSourceApplyWork === false,
      ),
      approvedDecisionDoesNotCreateSourceApplyPacket: availableDecisions
        .filter(decision => decision.resultingStatus === 'approved-for-apply-planning')
        .every(decision => decision.createsSourceApplyPacket === false),
      approvedDecisionRequiresManualCoordinatorAction: availableDecisions
        .filter(decision => decision.resultingStatus === 'approved-for-apply-planning')
        .every(decision => decision.requiresManualCoordinatorAction),
    },
    notes: [
      'This decision packet records coordinator choices for exact source-structure patch text only.',
      'Approving exact patch text opens a later apply-plan packet; it does not create source apply packets or mutate source files.',
      'Runtime expression impact must be acknowledged before structural apply planning can proceed.',
    ],
  };
}

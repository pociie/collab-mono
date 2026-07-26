import type { SourceStructurePatchDecisionPacket } from './sourceStructurePatchDecisionPacketModel';
import type { SourceStructurePatchProposal } from './sourceStructurePatchProposalModel';

export type SourceStructureApplyPlan = {
  schemaVersion: 'design-editor/source-structure-apply-plan/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructurePatchDecisionPacketId: string;
  sourceStructurePatchProposalId: string;
  status: 'requires-explicit-approval' | 'blocked-by-decision';
  selectedDecisionId: 'approve-source-structure-patch-text' | null;
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  createsSourceApplyPacket: false;
  plannedActions: Array<{
    id: string;
    proposalId: string;
    targetFile: string;
    lineStart: number | null;
    lineEnd: number | null;
    beforeSnippet: string;
    afterSnippet: string;
    revertSnippet: string;
    applyCommand: string;
    revertCommand: string;
    blockedCommands: string[];
    requiredApprovalEvidence: string[];
    runtimeExpressionAcknowledgementRequired: boolean;
    dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target';
    sourceApplyAllowed: false;
    writesSource: false;
    mutatesSourceApplyWork: false;
  }>;
  summary: {
    actionCount: number;
    blockedCommandCount: number;
    sourceWriteCount: 0;
  };
  assertions: {
    referencesPatchDecisionPacket: boolean;
    referencesPatchProposal: boolean;
    approveDecisionAvailable: boolean;
    noSourceWrites: boolean;
    noSourceApplyWorkMutation: boolean;
    noSourceApplyPacketCreated: boolean;
    allCommandsRemainBlocked: boolean;
    allActionsHaveRevertSnippet: boolean;
    runtimeExpressionImpactAcknowledgedByDecision: boolean;
  };
  notes: string[];
};

export function sourceStructureApplyPlanFromPatchDecision(
  decisionPacket: SourceStructurePatchDecisionPacket,
  patchProposal: SourceStructurePatchProposal,
  options: { generatedAt: string; id?: string },
): SourceStructureApplyPlan {
  const approveDecision = decisionPacket.availableDecisions.find(
    decision => decision.id === 'approve-source-structure-patch-text',
  );
  const approveDecisionAvailable = Boolean(
    approveDecision &&
    approveDecision.allowed &&
    approveDecision.acknowledgesRuntimeExpressionImpact &&
    approveDecision.resultingNextPacket === 'source-structure-apply-plan',
  );
  const canPlan =
    decisionPacket.packetStatus === 'ready-for-manual-decision' &&
    decisionPacket.assertions.exactPatchEvidencePassed &&
    decisionPacket.assertions.approvedDecisionDoesNotCreateSourceApplyPacket &&
    patchProposal.assertions.allProposalsHaveRevertSnippet &&
    approveDecisionAvailable;
  const plannedActions = canPlan
    ? patchProposal.proposals.map(proposal => ({
        id: `source-structure-apply-action-${proposal.operationId}`,
        proposalId: proposal.id,
        targetFile: proposal.targetFile,
        lineStart: proposal.lineStart,
        lineEnd: proposal.lineEnd,
        beforeSnippet: proposal.beforeSnippet,
        afterSnippet: proposal.afterSnippet,
        revertSnippet: proposal.revertSnippet,
        applyCommand: `source-structure apply ${proposal.id}`,
        revertCommand: `source-structure revert ${proposal.id}`,
        blockedCommands: [
          `source-structure apply ${proposal.id} --write-source`,
          `source-structure revert ${proposal.id} --write-source`,
        ],
        requiredApprovalEvidence: [
          `resources/artifacts/design-editor/runs/${patchProposal.runId}/source-structure-patch-decision-packet.json`,
          `resources/artifacts/design-editor/runs/${patchProposal.runId}/source-structure-patch-proposal.json`,
          `resources/artifacts/design-editor/runs/${patchProposal.runId}/source-structure-artifacts-schema-validation-report.json`,
        ],
        runtimeExpressionAcknowledgementRequired: proposal.requiresDynamicDataAcknowledgement,
        dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target' as const,
        sourceApplyAllowed: false as const,
        writesSource: false as const,
        mutatesSourceApplyWork: false as const,
      }))
    : [];

  return {
    schemaVersion: 'design-editor/source-structure-apply-plan/v1',
    id: options.id ?? `source-structure-apply-plan-${patchProposal.runId}`,
    runId: patchProposal.runId,
    generatedAt: options.generatedAt,
    sourceStructurePatchDecisionPacketId: decisionPacket.id,
    sourceStructurePatchProposalId: patchProposal.id,
    status: canPlan ? 'requires-explicit-approval' : 'blocked-by-decision',
    selectedDecisionId: canPlan ? 'approve-source-structure-patch-text' : null,
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    createsSourceApplyPacket: false,
    plannedActions,
    summary: {
      actionCount: plannedActions.length,
      blockedCommandCount: plannedActions.reduce(
        (total, action) => total + action.blockedCommands.length,
        0,
      ),
      sourceWriteCount: 0,
    },
    assertions: {
      referencesPatchDecisionPacket:
        decisionPacket.sourceStructurePatchProposalId === patchProposal.id,
      referencesPatchProposal:
        patchProposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
      approveDecisionAvailable,
      noSourceWrites: plannedActions.every(action => action.writesSource === false),
      noSourceApplyWorkMutation: plannedActions.every(
        action => action.mutatesSourceApplyWork === false,
      ),
      noSourceApplyPacketCreated: true,
      allCommandsRemainBlocked: plannedActions.every(action => action.blockedCommands.length >= 2),
      allActionsHaveRevertSnippet: plannedActions.every(action => action.revertSnippet.length > 0),
      runtimeExpressionImpactAcknowledgedByDecision:
        !patchProposal.proposals.some(proposal => proposal.requiresDynamicDataAcknowledgement) ||
        Boolean(approveDecision?.acknowledgesRuntimeExpressionImpact),
    },
    notes: [
      'Source-structure apply plans are non-executable planning artifacts.',
      'The plan records command shapes and blocked destructive commands only; it does not create source apply packets or mutate source files.',
      'A future explicit approval/apply packet must re-check source snippets before any destructive write can be allowed.',
    ],
  };
}

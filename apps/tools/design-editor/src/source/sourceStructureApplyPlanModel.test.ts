import { describe, expect, it } from 'vitest';
import type { SourceStructurePatchDecisionPacket } from './sourceStructurePatchDecisionPacketModel';
import type { SourceStructurePatchProposal } from './sourceStructurePatchProposalModel';
import { sourceStructureApplyPlanFromPatchDecision } from './sourceStructureApplyPlanModel';

describe('source structure apply plan model', () => {
  it('creates a non-executable apply plan with blocked apply and revert command shapes', () => {
    const plan = sourceStructureApplyPlanFromPatchDecision(
      decisionPacketFixture(),
      patchProposalFixture(),
      {
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(plan).toMatchObject({
      schemaVersion: 'design-editor/source-structure-apply-plan/v1',
      runId: 'run-source-structure-apply-plan',
      status: 'requires-explicit-approval',
      selectedDecisionId: 'approve-source-structure-patch-text',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
      summary: {
        actionCount: 1,
        blockedCommandCount: 2,
        sourceWriteCount: 0,
      },
      assertions: {
        referencesPatchDecisionPacket: true,
        referencesPatchProposal: true,
        approveDecisionAvailable: true,
        noSourceWrites: true,
        noSourceApplyWorkMutation: true,
        noSourceApplyPacketCreated: true,
        allCommandsRemainBlocked: true,
        allActionsHaveRevertSnippet: true,
        runtimeExpressionImpactAcknowledgedByDecision: true,
      },
    });
    expect(plan.plannedActions[0]).toMatchObject({
      proposalId: 'source-structure-patch-operation-candidate-selected-detail-remove-action',
      beforeSnippet:
        '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
      afterSnippet: '',
      revertSnippet:
        '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
      runtimeExpressionAcknowledgementRequired: true,
      dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
    });
  });

  it('blocks apply planning when approve decision is not allowed', () => {
    const decision = {
      ...decisionPacketFixture(),
      availableDecisions: decisionPacketFixture().availableDecisions.map(item =>
        item.id === 'approve-source-structure-patch-text' ? { ...item, allowed: false } : item,
      ),
    };

    const plan = sourceStructureApplyPlanFromPatchDecision(decision, patchProposalFixture(), {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(plan).toMatchObject({
      status: 'blocked-by-decision',
      selectedDecisionId: null,
      plannedActions: [],
      summary: {
        actionCount: 0,
        blockedCommandCount: 0,
        sourceWriteCount: 0,
      },
      assertions: {
        approveDecisionAvailable: false,
        noSourceWrites: true,
        noSourceApplyWorkMutation: true,
        noSourceApplyPacketCreated: true,
      },
    });
  });
});

function decisionPacketFixture(): SourceStructurePatchDecisionPacket {
  return {
    schemaVersion: 'design-editor/source-structure-patch-decision-packet/v1',
    id: 'source-structure-patch-decision-packet-run-source-structure-apply-plan',
    runId: 'run-source-structure-apply-plan',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructurePatchProposalId:
      'source-structure-patch-proposal-run-source-structure-apply-plan',
    packetStatus: 'ready-for-manual-decision',
    recommendedDecision: 'manual-review-required',
    availableDecisions: [
      {
        id: 'approve-source-structure-patch-text',
        label: 'Approve exact patch text for apply planning',
        allowed: true,
        resultingStatus: 'approved-for-apply-planning',
        resultingNextPacket: 'source-structure-apply-plan',
        requiresManualCoordinatorAction: true,
        acknowledgesRuntimeExpressionImpact: true,
        writesSource: false,
        mutatesSourceApplyWork: false,
        createsSourceApplyPacket: false,
        reason: 'Approve exact patch text for apply planning.',
        reviewArtifacts: [],
      },
    ],
    assertions: {
      referencesPatchProposal: true,
      exactPatchEvidencePassed: true,
      runtimeExpressionImpactRequiresAcknowledgement: true,
      decisionPacketDoesNotWriteSource: true,
      decisionPacketDoesNotMutateSourceApplyWork: true,
      approvedDecisionDoesNotCreateSourceApplyPacket: true,
      approvedDecisionRequiresManualCoordinatorAction: true,
    },
    notes: [],
  };
}

function patchProposalFixture(): SourceStructurePatchProposal {
  return {
    schemaVersion: 'design-editor/source-structure-patch-proposal/v1',
    id: 'source-structure-patch-proposal-run-source-structure-apply-plan',
    runId: 'run-source-structure-apply-plan',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructureWorkPacketsId: 'source-structure-work-packets-run-source-structure-apply-plan',
    status: 'ready-for-coordinator-review',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    proposals: [
      {
        id: 'source-structure-patch-operation-candidate-selected-detail-remove-action',
        workPacketId: 'source-structure-work-operation-candidate-selected-detail-remove-action',
        operationId: 'operation-candidate-selected-detail-remove-action',
        candidateId: 'candidate-selected-detail-remove-action',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        targetSelector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
        patchKind: 'remove-jsx-line-by-anchor',
        status: 'draft',
        lineStart: 125,
        lineEnd: 125,
        beforeSnippet:
          '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
        afterSnippet: '',
        revertSnippet:
          '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
        sourceContainsBeforeSnippet: true,
        selectedTargetRuntimeExpressionCount: 1,
        requiresDynamicDataAcknowledgement: true,
        dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
        sourceApplyAllowed: false,
        writesSource: false,
        mutatesSourceApplyWork: false,
        reason: 'Exact patch text is captured for coordinator review only.',
      },
    ],
    summary: {
      proposalCount: 1,
      exactPatchProposalCount: 1,
      manualPatchRequiredCount: 0,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesWorkPackets: true,
      allProposalsHaveBeforeSnippet: true,
      allProposalsHaveRevertSnippet: true,
      allSourceSnippetsFound: true,
      noSourceWrites: true,
      noSourceApplyWorkMutation: true,
      sourceApplyBlocked: true,
    },
    notes: [],
  };
}

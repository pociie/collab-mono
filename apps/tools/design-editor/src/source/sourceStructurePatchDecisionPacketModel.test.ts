import { describe, expect, it } from 'vitest';
import type { SourceStructurePatchProposal } from './sourceStructurePatchProposalModel';
import { sourceStructurePatchDecisionPacketFromProposal } from './sourceStructurePatchDecisionPacketModel';

describe('source structure patch decision packet model', () => {
  it('creates manual approve, defer, and reject decisions without opening source apply', () => {
    const packet = sourceStructurePatchDecisionPacketFromProposal(patchProposalFixture(), {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(packet).toMatchObject({
      schemaVersion: 'design-editor/source-structure-patch-decision-packet/v1',
      runId: 'run-source-structure-patch-decision',
      sourceStructurePatchProposalId:
        'source-structure-patch-proposal-run-source-structure-patch-decision',
      packetStatus: 'ready-for-manual-decision',
      recommendedDecision: 'manual-review-required',
      assertions: {
        referencesPatchProposal: true,
        exactPatchEvidencePassed: true,
        runtimeExpressionImpactRequiresAcknowledgement: true,
        decisionPacketDoesNotWriteSource: true,
        decisionPacketDoesNotMutateSourceApplyWork: true,
        approvedDecisionDoesNotCreateSourceApplyPacket: true,
        approvedDecisionRequiresManualCoordinatorAction: true,
      },
    });

    expect(packet.availableDecisions.map(decision => decision.id)).toEqual([
      'approve-source-structure-patch-text',
      'defer-source-structure-patch-text',
      'reject-source-structure-patch-text',
    ]);
    expect(packet.availableDecisions[0]).toMatchObject({
      allowed: true,
      resultingNextPacket: 'source-structure-apply-plan',
      acknowledgesRuntimeExpressionImpact: true,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
    });
  });

  it('blocks approval when exact patch evidence is missing', () => {
    const proposal = {
      ...patchProposalFixture(),
      status: 'blocked-by-work-packet' as const,
      assertions: {
        ...patchProposalFixture().assertions,
        allProposalsHaveRevertSnippet: false,
      },
    };

    const packet = sourceStructurePatchDecisionPacketFromProposal(proposal, {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(packet).toMatchObject({
      packetStatus: 'blocked-missing-exact-patch',
      recommendedDecision: 'defer-until-exact-patch-evidence-passes',
      assertions: {
        exactPatchEvidencePassed: false,
        decisionPacketDoesNotWriteSource: true,
        decisionPacketDoesNotMutateSourceApplyWork: true,
      },
    });
    expect(
      packet.availableDecisions.find(
        decision => decision.id === 'approve-source-structure-patch-text',
      )?.allowed,
    ).toBe(false);
  });
});

function patchProposalFixture(): SourceStructurePatchProposal {
  return {
    schemaVersion: 'design-editor/source-structure-patch-proposal/v1',
    id: 'source-structure-patch-proposal-run-source-structure-patch-decision',
    runId: 'run-source-structure-patch-decision',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructureWorkPacketsId:
      'source-structure-work-packets-run-source-structure-patch-decision',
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

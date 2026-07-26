import { describe, expect, it } from 'vitest';
import type { SourceStructureWorkPackets } from './sourceStructureWorkPacketModel';
import { sourceStructurePatchProposalFromWorkPackets } from './sourceStructurePatchProposalModel';

describe('source structure patch proposal model', () => {
  it('captures exact before, after, and revert snippets without allowing source writes', () => {
    const proposal = sourceStructurePatchProposalFromWorkPackets(
      workPacketsFixture(),
      {
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx': [
          '          <article className="workflow-bridge">\n',
          '            <span>제안 작업</span>\n',
          '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
          '            <em>runtime evidence와 refactor recommendation이 이 작업 후보를 뒷받침합니다.</em>\n',
          '          </article>\n',
        ].join(''),
      },
      { generatedAt: '2026-07-11T00:00:00.000Z' },
    );

    expect(proposal).toMatchObject({
      schemaVersion: 'design-editor/source-structure-patch-proposal/v1',
      status: 'ready-for-coordinator-review',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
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
    });
    expect(proposal.proposals[0]).toMatchObject({
      patchKind: 'remove-jsx-line-by-anchor',
      beforeSnippet:
        '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
      afterSnippet: '',
      revertSnippet:
        '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
      lineStart: 3,
      lineEnd: 3,
      selectedTargetRuntimeExpressionCount: 1,
      requiresDynamicDataAcknowledgement: true,
      dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
      sourceApplyAllowed: false,
      writesSource: false,
    });
  });

  it('blocks proposal creation when work packets are not ready for patch authoring', () => {
    const blockedPackets = {
      ...workPacketsFixture(),
      packets: [],
      assertions: {
        ...workPacketsFixture().assertions,
        operationPlanReadyForReview: false,
      },
    };

    const proposal = sourceStructurePatchProposalFromWorkPackets(
      blockedPackets,
      {},
      {
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(proposal).toMatchObject({
      status: 'blocked-by-work-packet',
      proposals: [],
      summary: {
        proposalCount: 0,
        exactPatchProposalCount: 0,
        manualPatchRequiredCount: 0,
        sourceWriteCount: 0,
      },
      assertions: {
        noSourceWrites: true,
        noSourceApplyWorkMutation: true,
        sourceApplyBlocked: true,
      },
    });
  });
});

function workPacketsFixture(): SourceStructureWorkPackets {
  return {
    schemaVersion: 'design-editor/source-structure-work-packets/v1',
    id: 'source-structure-work-packets-run-source-structure-patch',
    runId: 'run-source-structure-patch',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructureOperationPlanId: 'source-structure-operation-plan-run-source-structure-patch',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    packets: [
      {
        schemaVersion: 'design-editor/source-structure-work-packet/v1',
        id: 'source-structure-work-operation-candidate-selected-detail-remove-action',
        operationPlanId: 'source-structure-operation-plan-run-source-structure-patch',
        operationId: 'operation-candidate-selected-detail-remove-action',
        candidateId: 'candidate-selected-detail-remove-action',
        nodeId: 'selected-module-detail',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        targetSelector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
        operationType: 'remove-jsx-subtree-by-anchor',
        status: 'ready-for-exact-patch-authoring',
        requiredNextPacket: 'exact-source-patch-authoring',
        requiredApprovalModes: ['source-structure-apply', 'source-structure-revert'],
        sourceAnchors: [{ attribute: 'data-slot', value: 'proposed-action', foundInSource: true }],
        implementationSteps: ['Remove the selected JSX target.'],
        patchAuthoringRequirements: [
          'Capture the exact source snippet before editing.',
          'Write an explicit before/after patch proposal for coordinator review.',
          'Generate a matching revert snippet before destructive source apply is allowed.',
        ],
        revertPlan: {
          required: true,
          strategy: 'restore-recorded-source-snippet-before-apply',
          notes: ['Restore the captured source line.'],
        },
        dynamicDataPolicy: 'preserve-runtime-values',
        sourceApplyAllowed: false,
        writesSource: false,
        mutatesSourceApplyWork: false,
        reason: 'Work packet is ready for exact patch authoring.',
      },
    ],
    summary: {
      packetCount: 1,
      readyForPatchAuthoringCount: 1,
      blockedPacketCount: 0,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesOperationPlan: true,
      operationPlanReadyForReview: true,
      allPacketsPreserveDynamicData: true,
      allPacketsRequirePatchAuthoring: true,
      allPacketsHaveRevertRequirement: true,
      noSourceWrites: true,
      noSourceApplyWorkMutation: true,
    },
    notes: [],
  };
}

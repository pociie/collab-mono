import { describe, expect, it } from 'vitest';
import type { SourceStructureOperationPlan } from './sourceStructureOperationPlanModel';
import { sourceStructureWorkPacketsFromOperationPlan } from './sourceStructureWorkPacketModel';

describe('source structure work packet model', () => {
  it('turns reviewed operation plans into exact patch authoring packets without opening source apply', () => {
    const bundle = sourceStructureWorkPacketsFromOperationPlan(operationPlanFixture(), {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(bundle).toMatchObject({
      schemaVersion: 'design-editor/source-structure-work-packets/v1',
      runId: 'run-source-structure-work',
      sourceStructureOperationPlanId: 'source-structure-operation-plan-run-source-structure-work',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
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
    });
    expect(bundle.packets[0]).toMatchObject({
      schemaVersion: 'design-editor/source-structure-work-packet/v1',
      id: 'source-structure-work-operation-candidate-selected-detail-remove-action',
      status: 'ready-for-exact-patch-authoring',
      requiredNextPacket: 'exact-source-patch-authoring',
      requiredApprovalModes: ['source-structure-apply', 'source-structure-revert'],
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
      dynamicDataPolicy: 'preserve-runtime-values',
    });
    expect(bundle.packets[0].patchAuthoringRequirements.join(' ')).toContain(
      'exact source snippet',
    );
  });

  it('does not create work packets when the operation plan is not approved for review', () => {
    const blockedPlan = {
      ...operationPlanFixture(),
      status: 'blocked-by-decision' as const,
      operations: [],
      summary: {
        operationCount: 0,
        reversibleOperationCount: 0,
        blockedOperationCount: 1,
        sourceWriteCount: 0 as const,
      },
      assertions: {
        ...operationPlanFixture().assertions,
        approvedMappingDecisionPresent: false,
        allOperationsHaveRevertPlan: true,
      },
    };

    const bundle = sourceStructureWorkPacketsFromOperationPlan(blockedPlan, {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(bundle.packets).toEqual([]);
    expect(bundle.summary).toMatchObject({
      packetCount: 0,
      readyForPatchAuthoringCount: 0,
      blockedPacketCount: 1,
      sourceWriteCount: 0,
    });
    expect(bundle.assertions.operationPlanReadyForReview).toBe(false);
    expect(bundle.assertions.noSourceWrites).toBe(true);
  });
});

function operationPlanFixture(): SourceStructureOperationPlan {
  return {
    schemaVersion: 'design-editor/source-structure-operation-plan/v1',
    id: 'source-structure-operation-plan-run-source-structure-work',
    runId: 'run-source-structure-work',
    generatedAt: '2026-07-11T00:00:00.000Z',
    status: 'ready-for-coordinator-review',
    sourceStructureDecisionPacketId: 'source-structure-decision-packet-run-source-structure-work',
    sourceStructurePacketId: 'source-structure-packet-run-source-structure-work',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    operations: [
      {
        id: 'operation-candidate-selected-detail-remove-action',
        candidateId: 'candidate-selected-detail-remove-action',
        nodeId: 'selected-module-detail',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        targetSelector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
        operationType: 'remove-jsx-subtree-by-anchor',
        status: 'draft',
        sourceAnchorStatus: 'found',
        anchorConfidence: 'high',
        anchorSearch: [{ attribute: 'data-slot', value: 'proposed-action', foundInSource: true }],
        implementationSteps: [
          'Find the selected JSX subtree.',
          'Preserve runtime module, metric, issue, and recommendation values outside the selected structural element.',
        ],
        revertPlan: {
          required: true,
          strategy: 'restore-recorded-source-snippet-before-apply',
          notes: ['Restore the captured snippet before any revert is considered complete.'],
        },
        dynamicDataPolicy: 'preserve-runtime-values',
        sourceApplyAllowed: false,
        writesSource: false,
        mutatesSourceApplyWork: false,
        reason:
          'Operation planning is draft-only until a source approval gate accepts exact patch text.',
      },
    ],
    summary: {
      operationCount: 1,
      reversibleOperationCount: 1,
      blockedOperationCount: 0,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesDecisionPacket: true,
      referencesSourceStructurePacket: true,
      approvedMappingDecisionPresent: true,
      noSourceWrites: true,
      noSourceApplyWorkMutation: true,
      allOperationsHaveRevertPlan: true,
      dynamicDataPreserved: true,
    },
    notes: [],
  };
}

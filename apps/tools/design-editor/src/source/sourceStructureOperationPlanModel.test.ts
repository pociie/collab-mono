import { describe, expect, it } from 'vitest';
import type { SourceStructureDecisionPacket } from './sourceStructureDecisionPacketModel';
import type { SourceStructurePacket } from './sourceStructurePacketModel';
import { sourceStructureOperationPlanFromDecision } from './sourceStructureOperationPlanModel';

describe('source structure operation plan model', () => {
  it('creates draft source operations with revert plans after coordinator mapping approval is available', () => {
    const sourceStructurePacket = sourceStructurePacketFixture();
    const decisionPacket = decisionPacketFixture({
      approveAllowed: true,
      sourceStructureEvidencePassed: true,
      approvedDecisionDoesNotCreateSourceOperations: true,
    });

    const plan = sourceStructureOperationPlanFromDecision(
      decisionPacket,
      sourceStructurePacket,
      {
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx': `
          <article className="workflow-bridge">
            <strong data-slot="proposed-action">Action</strong>
          </article>
        `,
      },
      { generatedAt: '2026-07-11T00:00:00.000Z' },
    );

    expect(plan).toMatchObject({
      schemaVersion: 'design-editor/source-structure-operation-plan/v1',
      runId: 'run-source-structure-operation-plan',
      status: 'ready-for-coordinator-review',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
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
    });
    expect(plan.operations).toEqual([
      expect.objectContaining({
        id: 'operation-candidate-selected-detail-remove-action',
        operationType: 'remove-jsx-subtree-by-anchor',
        status: 'draft',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        dynamicDataPolicy: 'preserve-runtime-values',
        sourceApplyAllowed: false,
        writesSource: false,
        mutatesSourceApplyWork: false,
        revertPlan: expect.objectContaining({
          required: true,
          strategy: 'restore-recorded-source-snippet-before-apply',
        }),
      }),
    ]);
    expect(plan.operations[0].anchorSearch).toEqual([
      { attribute: 'data-component', value: 'selected-module-detail', foundInSource: false },
      { attribute: 'data-slot', value: 'proposed-action', foundInSource: true },
    ]);
    expect(plan.operations[0].implementationSteps.join(' ')).toContain('Preserve runtime module');
  });

  it('blocks operation planning when coordinator approval is not available', () => {
    const sourceStructurePacket = sourceStructurePacketFixture();
    const decisionPacket = decisionPacketFixture({
      approveAllowed: false,
      sourceStructureEvidencePassed: false,
      approvedDecisionDoesNotCreateSourceOperations: true,
    });

    const plan = sourceStructureOperationPlanFromDecision(
      decisionPacket,
      sourceStructurePacket,
      {},
      { generatedAt: '2026-07-11T00:00:00.000Z' },
    );

    expect(plan).toMatchObject({
      status: 'blocked-by-decision',
      operations: [],
      summary: {
        operationCount: 0,
        reversibleOperationCount: 0,
        blockedOperationCount: 1,
        sourceWriteCount: 0,
      },
      assertions: {
        approvedMappingDecisionPresent: false,
        noSourceWrites: true,
        noSourceApplyWorkMutation: true,
        allOperationsHaveRevertPlan: true,
        dynamicDataPreserved: true,
      },
    });
  });
});

function sourceStructurePacketFixture(): SourceStructurePacket {
  return {
    schemaVersion: 'design-editor/source-structure-packet/v1',
    id: 'source-structure-packet-run-source-structure-operation-plan',
    runId: 'run-source-structure-operation-plan',
    generatedAt: '2026-07-11T00:00:00.000Z',
    status: 'requires-coordinator-approval',
    sourceApplyAllowed: false,
    writesSource: false,
    proposalReviewId: 'structural-proposal-review-run-source-structure-operation-plan',
    sourceStructureMapId: 'source-structure-map-run-source-structure-operation-plan',
    records: [
      {
        candidateId: 'candidate-selected-detail-remove-action',
        nodeId: 'selected-module-detail',
        targetSelector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        requestedChange: 'remove',
        proposalStatus: 'blocked',
        sourceAnchorStatus: 'found',
        anchorConfidence: 'high',
        requiredDecision: 'source-structure-mapping-required',
        recommendedNextPacket: 'source-structure-approval',
        sourceOperations: [],
        reason: 'Structural proposal requires coordinator mapping before source work.',
      },
    ],
    summary: {
      recordCount: 1,
      highConfidenceCount: 1,
      mediumConfidenceCount: 0,
      lowConfidenceCount: 0,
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
      proposalReviewReferenced: true,
      sourceStructureMapReferenced: true,
      allRecordsRequireCoordinatorDecision: true,
      allRecordsHaveAnchorEvidence: true,
      noSourceOperationsExposed: true,
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [],
  };
}

function decisionPacketFixture(options: {
  approveAllowed: boolean;
  sourceStructureEvidencePassed: boolean;
  approvedDecisionDoesNotCreateSourceOperations: boolean;
}): SourceStructureDecisionPacket {
  return {
    schemaVersion: 'design-editor/source-structure-decision-packet/v1',
    id: 'source-structure-decision-packet-run-source-structure-operation-plan',
    runId: 'run-source-structure-operation-plan',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructurePacketId: 'source-structure-packet-run-source-structure-operation-plan',
    packetStatus: options.approveAllowed
      ? 'ready-for-manual-decision'
      : 'blocked-missing-anchor-evidence',
    recommendedDecision: options.approveAllowed
      ? 'manual-review-required'
      : 'defer-until-anchor-evidence-passes',
    availableDecisions: [
      {
        id: 'approve-source-structure-mapping',
        label: 'Approve mapping for operation planning',
        allowed: options.approveAllowed,
        resultingStatus: 'approved-for-operation-planning',
        resultingNextPacket: 'source-structure-operation-plan',
        requiresManualCoordinatorAction: true,
        writesSource: false,
        mutatesSourceApplyWork: false,
        createsSourceOperations: false,
        reason: 'Approve mapping evidence for operation planning.',
        reviewArtifacts: [],
      },
    ],
    assertions: {
      referencesSourceStructurePacket: true,
      sourceStructureEvidencePassed: options.sourceStructureEvidencePassed,
      decisionPacketDoesNotWriteSource: true,
      decisionPacketDoesNotMutateSourceApplyWork: true,
      approvedDecisionDoesNotCreateSourceOperations:
        options.approvedDecisionDoesNotCreateSourceOperations,
      approvedDecisionRequiresManualCoordinatorAction: true,
    },
    notes: [],
  };
}

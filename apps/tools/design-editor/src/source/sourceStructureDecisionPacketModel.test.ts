import { describe, expect, it } from 'vitest';
import type { SourceStructurePacket } from './sourceStructurePacketModel';
import { sourceStructureDecisionPacketFromSourceStructurePacket } from './sourceStructureDecisionPacketModel';

describe('source structure decision packet model', () => {
  it('allows coordinator approval for operation planning only when anchor evidence passed', () => {
    const sourceStructurePacket = sourceStructurePacketFixture({
      allRecordsHaveAnchorEvidence: true,
      noSourceOperationsExposed: true,
      sourceApplyRemainsApprovalGated: true,
    });

    const decisionPacket = sourceStructureDecisionPacketFromSourceStructurePacket(
      sourceStructurePacket,
      {
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(decisionPacket).toMatchObject({
      schemaVersion: 'design-editor/source-structure-decision-packet/v1',
      runId: 'run-source-structure-decision',
      sourceStructurePacketId: 'source-structure-packet-run-source-structure-decision',
      packetStatus: 'ready-for-manual-decision',
      recommendedDecision: 'manual-review-required',
      assertions: {
        referencesSourceStructurePacket: true,
        sourceStructureEvidencePassed: true,
        decisionPacketDoesNotWriteSource: true,
        decisionPacketDoesNotMutateSourceApplyWork: true,
        approvedDecisionDoesNotCreateSourceOperations: true,
        approvedDecisionRequiresManualCoordinatorAction: true,
      },
    });

    expect(decisionPacket.availableDecisions).toEqual([
      expect.objectContaining({
        id: 'approve-source-structure-mapping',
        allowed: true,
        resultingStatus: 'approved-for-operation-planning',
        resultingNextPacket: 'source-structure-operation-plan',
        writesSource: false,
        mutatesSourceApplyWork: false,
        createsSourceOperations: false,
      }),
      expect.objectContaining({
        id: 'defer-source-structure-mapping',
        allowed: true,
        resultingStatus: 'deferred',
        resultingNextPacket: 'source-structure-evidence-task',
      }),
      expect.objectContaining({
        id: 'reject-source-structure-mapping',
        allowed: true,
        resultingStatus: 'rejected',
        resultingNextPacket: 'none',
      }),
    ]);
  });

  it('blocks approval while still allowing defer or reject when anchor evidence is missing', () => {
    const sourceStructurePacket = sourceStructurePacketFixture({
      allRecordsHaveAnchorEvidence: false,
      noSourceOperationsExposed: true,
      sourceApplyRemainsApprovalGated: true,
    });

    const decisionPacket = sourceStructureDecisionPacketFromSourceStructurePacket(
      sourceStructurePacket,
      {
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(decisionPacket).toMatchObject({
      packetStatus: 'blocked-missing-anchor-evidence',
      recommendedDecision: 'defer-until-anchor-evidence-passes',
      assertions: {
        sourceStructureEvidencePassed: false,
        decisionPacketDoesNotWriteSource: true,
        decisionPacketDoesNotMutateSourceApplyWork: true,
      },
    });
    expect(
      decisionPacket.availableDecisions.find(
        decision => decision.id === 'approve-source-structure-mapping',
      ),
    ).toMatchObject({
      allowed: false,
      resultingNextPacket: 'source-structure-operation-plan',
      createsSourceOperations: false,
    });
    expect(
      decisionPacket.availableDecisions.find(
        decision => decision.id === 'defer-source-structure-mapping',
      ),
    ).toMatchObject({ allowed: true });
    expect(
      decisionPacket.availableDecisions.find(
        decision => decision.id === 'reject-source-structure-mapping',
      ),
    ).toMatchObject({ allowed: true });
  });
});

function sourceStructurePacketFixture(
  assertions: Pick<
    SourceStructurePacket['assertions'],
    'allRecordsHaveAnchorEvidence' | 'noSourceOperationsExposed' | 'sourceApplyRemainsApprovalGated'
  >,
): SourceStructurePacket {
  return {
    schemaVersion: 'design-editor/source-structure-packet/v1',
    id: 'source-structure-packet-run-source-structure-decision',
    runId: 'run-source-structure-decision',
    generatedAt: '2026-07-11T00:00:00.000Z',
    status: 'requires-coordinator-approval',
    sourceApplyAllowed: false,
    writesSource: false,
    proposalReviewId: 'structural-proposal-review-run-source-structure-decision',
    sourceStructureMapId: 'source-structure-map-run-source-structure-decision',
    records: [],
    summary: {
      recordCount: 0,
      highConfidenceCount: 0,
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
      ...assertions,
    },
    notes: [],
  };
}

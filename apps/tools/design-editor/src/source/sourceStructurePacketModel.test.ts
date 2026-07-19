import { describe, expect, it } from 'vitest';
import type { PreviewOperation } from '../preview/previewMessages';
import { sourceCandidatesFromPreviewRequest } from './sourceCandidateModel';
import { sourceStructureMapFromCandidates } from './sourceStructureMapModel';
import { sourceStructurePacketFromReview } from './sourceStructurePacketModel';
import { structuralProposalReviewFromCandidates } from './structuralProposalReviewModel';

describe('source structure packet model', () => {
  it('combines blocked structural proposals with source anchors as coordinator input only', () => {
    const operations: PreviewOperation[] = [
      {
        id: 'selected-detail-remove-action',
        kind: 'attribute-toggle',
        nodeId: 'selected-module-detail',
        selector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
        property: 'data-design-structural-proposal',
        value: 'remove',
      },
    ];
    const candidates = sourceCandidatesFromPreviewRequest({
      nodeId: 'selected-module-detail',
      controlId: 'selected-detail-structure',
      label: 'Structure',
      operations,
    });
    const review = structuralProposalReviewFromCandidates(candidates, {
      runId: 'run-source-structure-packet',
      generatedAt: '2026-07-11T00:00:00.000Z',
    });
    const map = sourceStructureMapFromCandidates(
      candidates,
      {
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx': `
        <section data-component="selected-module-detail">
          <strong data-slot="proposed-action">Action</strong>
        </section>
      `,
      },
      {
        runId: 'run-source-structure-packet',
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    const packet = sourceStructurePacketFromReview(review, map, {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(packet).toMatchObject({
      schemaVersion: 'design-editor/source-structure-packet/v1',
      runId: 'run-source-structure-packet',
      status: 'requires-coordinator-approval',
      sourceApplyAllowed: false,
      writesSource: false,
      proposalReviewId: 'structural-proposal-review-run-source-structure-packet',
      sourceStructureMapId: 'source-structure-map-run-source-structure-packet',
      summary: {
        recordCount: 1,
        highConfidenceCount: 1,
        mediumConfidenceCount: 0,
        lowConfidenceCount: 0,
        sourceOperationCount: 0,
      },
      assertions: {
        proposalReviewReferenced: true,
        sourceStructureMapReferenced: true,
        allRecordsRequireCoordinatorDecision: true,
        allRecordsHaveAnchorEvidence: true,
        noSourceOperationsExposed: true,
        sourceApplyRemainsApprovalGated: true,
      },
    });
    expect(packet.decisionBoundary).toMatchObject({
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
    });
    expect(packet.records).toEqual([
      expect.objectContaining({
        candidateId: 'candidate-selected-detail-remove-action',
        nodeId: 'selected-module-detail',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        requestedChange: 'remove',
        proposalStatus: 'blocked',
        sourceAnchorStatus: 'found',
        anchorConfidence: 'high',
        requiredDecision: 'source-structure-mapping-required',
        recommendedNextPacket: 'source-structure-approval',
        sourceOperations: [],
      }),
    ]);
  });

  it('keeps missing anchor packets low confidence and still approval-gated', () => {
    const operations: PreviewOperation[] = [
      {
        id: 'selected-detail-missing-action',
        kind: 'attribute-toggle',
        nodeId: 'selected-module-detail',
        selector: '[data-component="selected-module-detail"] [data-slot="missing-action"]',
        property: 'data-design-structural-proposal',
        value: 'remove',
      },
    ];
    const candidates = sourceCandidatesFromPreviewRequest({
      nodeId: 'selected-module-detail',
      controlId: 'selected-detail-structure',
      label: 'Structure',
      operations,
    });
    const review = structuralProposalReviewFromCandidates(candidates, {
      runId: 'run-missing-anchor-packet',
      generatedAt: '2026-07-11T00:00:00.000Z',
    });
    const map = sourceStructureMapFromCandidates(
      candidates,
      {},
      {
        runId: 'run-missing-anchor-packet',
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    const packet = sourceStructurePacketFromReview(review, map, {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(packet.summary).toMatchObject({
      highConfidenceCount: 0,
      mediumConfidenceCount: 0,
      lowConfidenceCount: 1,
      sourceOperationCount: 0,
    });
    expect(packet.records[0]).toMatchObject({
      sourceAnchorStatus: 'missing',
      anchorConfidence: 'low',
      sourceOperations: [],
    });
    expect(packet.assertions).toMatchObject({
      allRecordsHaveAnchorEvidence: false,
      noSourceOperationsExposed: true,
      sourceApplyRemainsApprovalGated: true,
    });
  });
});

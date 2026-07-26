import { describe, expect, it } from 'vitest';
import type { PreviewOperation } from '../preview/previewMessages';
import { sourceCandidatesFromPreviewRequest } from './sourceCandidateModel';
import { structuralProposalReviewFromCandidates } from './structuralProposalReviewModel';

describe('structural proposal review model', () => {
  it('exports structural proposals as blocked non-source review entries', () => {
    const operations: PreviewOperation[] = [
      {
        id: 'selected-detail-remove-action',
        kind: 'attribute-toggle',
        nodeId: 'selected-module-detail',
        selector: "[data-component='selected-module-detail'] [data-slot='detail-action']",
        property: 'data-design-structural-proposal',
        value: 'remove',
      },
      {
        id: 'module-table-density-token',
        kind: 'css-variable',
        nodeId: 'module-priority-table',
        selector: "[data-component='module-priority-table']",
        property: '--module-table-cell-padding-y',
        value: '8px',
        sourceBinding: {
          kind: 'token-reference',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
          tokenPath: 'layout.table.cell.tight',
          approvalRequired: true,
        },
      },
    ];
    const candidates = sourceCandidatesFromPreviewRequest({
      nodeId: 'selected-module-detail',
      controlId: 'selected-detail-structure',
      label: 'Structure',
      operations,
    });

    const review = structuralProposalReviewFromCandidates(candidates, {
      runId: 'run-structural-review',
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(review).toMatchObject({
      schemaVersion: 'design-editor/structural-proposal-review/v1',
      runId: 'run-structural-review',
      sourceApplyAllowed: false,
      writesSource: false,
      summary: {
        proposalCount: 1,
        blockedCount: 1,
        sourceOperationCount: 0,
      },
      assertions: {
        allProposalsAreStructuralReview: true,
        allProposalsRemainBlocked: true,
        noSourceOperationsExposed: true,
        sourceApplyRemainsApprovalGated: true,
      },
    });
    expect(review.proposals).toHaveLength(1);
    expect(review.proposals[0]).toMatchObject({
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetSelector: "[data-component='selected-module-detail'] [data-slot='detail-action']",
      operationKind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'remove',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      requiredDecision: 'source-structure-mapping-required',
      recommendedNextPacket: 'source-structure-review',
      sourceOperations: [],
    });
    expect(
      review.proposals.some(
        proposal => proposal.candidateId === 'candidate-module-table-density-token',
      ),
    ).toBe(false);
  });
});

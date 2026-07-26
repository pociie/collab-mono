import { describe, expect, it } from 'vitest';
import type { PreviewOperation } from '../preview/previewMessages';
import { sourceCandidatesFromPreviewRequest } from './sourceCandidateModel';
import { sourceStructureMapFromCandidates } from './sourceStructureMapModel';

describe('source structure map model', () => {
  it('maps structural-review candidates to source anchors without exposing source operations', () => {
    const operations: PreviewOperation[] = [
      {
        id: 'selected-detail-remove-action',
        kind: 'attribute-toggle',
        nodeId: 'selected-module-detail',
        selector: '[data-component="selected-module-detail"] [data-slot="detail-action"]',
        property: 'data-design-structural-proposal',
        value: 'remove',
      },
      {
        id: 'selected-detail-token',
        kind: 'css-variable',
        nodeId: 'selected-module-detail',
        selector: '[data-component="selected-module-detail"]',
        property: '--selected-detail-panel-height',
        value: '360px',
      },
    ];
    const candidates = sourceCandidatesFromPreviewRequest({
      nodeId: 'selected-module-detail',
      controlId: 'selected-detail-structure',
      label: 'Structure',
      operations,
    });

    const map = sourceStructureMapFromCandidates(
      candidates,
      {
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx': `
        <section data-component="selected-module-detail">
          <strong data-slot="detail-action">Action</strong>
        </section>
      `,
      },
      {
        runId: 'run-source-structure',
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(map).toMatchObject({
      schemaVersion: 'design-editor/source-structure-map/v1',
      runId: 'run-source-structure',
      sourceApplyAllowed: false,
      writesSource: false,
      summary: {
        entryCount: 1,
        foundAnchorCount: 1,
        partialAnchorCount: 0,
        missingAnchorCount: 0,
        sourceOperationCount: 0,
      },
      assertions: {
        allEntriesAreStructuralReview: true,
        allEntriesRemainReviewOnly: true,
        noSourceOperationsExposed: true,
        sourceApplyRemainsApprovalGated: true,
      },
    });
    expect(map.entries).toHaveLength(1);
    expect(map.entries[0]).toMatchObject({
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'review-only',
      sourceAnchorStatus: 'found',
      recommendedNextPacket: 'source-structure-review',
      sourceOperations: [],
    });
    expect(map.entries[0].selectorAnchors).toEqual([
      { attribute: 'data-component', value: 'selected-module-detail', foundInSource: true },
      { attribute: 'data-slot', value: 'detail-action', foundInSource: true },
    ]);
    expect(map.entries.some(entry => entry.candidateId === 'candidate-selected-detail-token')).toBe(
      false,
    );
  });

  it('marks structural anchors as partial when only some selector anchors exist in source', () => {
    const operations: PreviewOperation[] = [
      {
        id: 'selected-detail-missing-slot',
        kind: 'attribute-toggle',
        nodeId: 'selected-module-detail',
        selector: '[data-component="selected-module-detail"] [data-slot="missing-slot"]',
        property: 'data-design-structural-proposal',
        value: 'remove',
      },
    ];
    const [candidate] = sourceCandidatesFromPreviewRequest({
      nodeId: 'selected-module-detail',
      controlId: 'selected-detail-structure',
      label: 'Structure',
      operations,
    });

    const map = sourceStructureMapFromCandidates(
      [candidate],
      {
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx':
          '<section data-component="selected-module-detail" />',
      },
      {
        runId: 'run-partial-anchor',
        generatedAt: '2026-07-11T00:00:00.000Z',
      },
    );

    expect(map.summary).toMatchObject({
      foundAnchorCount: 0,
      partialAnchorCount: 1,
      missingAnchorCount: 0,
    });
    expect(map.entries[0].sourceAnchorStatus).toBe('partial');
  });
});

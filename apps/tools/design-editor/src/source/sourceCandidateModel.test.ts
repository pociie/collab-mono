import { describe, expect, it } from 'vitest';
import {
  sourceCandidateFromOperation,
  sourcePatchCandidateFromPlacementProposal,
} from './sourceCandidateModel';
import type { PreviewOperation } from '../preview/previewMessages';

describe('source candidate model', () => {
  it('preserves structural placement as a blocked no-DOM proposal candidate', () => {
    const candidate = sourcePatchCandidateFromPlacementProposal({
      schemaVersion: 'design-editor/placement-provenance/v1',
      sessionId: 'proposal-1',
      inputMethod: 'keyboard',
      candidate: {
        id: 'recipe-1',
        kind: 'component-recipe',
        originalTargetId: 'runtime-static-correlation',
        originalTargetSelector: "[data-component='runtime-static-correlation']",
        requiredCapability: 'component-recipe:runtime-static-correlation',
        executionPolicy: 'proposal-only',
      },
      variantSet: { artifactRevision: 4, requestId: 'request-1' },
      dropTarget: {
        zoneId: 'runtime-static-correlation:component',
        targetId: 'runtime-static-correlation',
        selector: "[data-component='runtime-static-correlation']",
        targetKind: 'component',
        layoutContextRevision: 8,
      },
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation',
        anchorTargetId: 'runtime-static-correlation',
        normalizedPoint: { x: 0.5, y: 0.5 },
        requiredCapability: 'component-recipe:runtime-static-correlation',
        layoutContextRevision: 8,
      },
      disposition: 'proposal-only',
      previewSemantics: 'proposal-only',
      proposalReason: 'candidate-requires-structural-placement',
      acceptedPreviewEvidence: {
        state: 'not-applied-proposal',
        operationIds: [],
        atomic: false,
        rollbackSupported: false,
        writesSource: false,
      },
      createdAt: '2026-08-05T00:00:00.000Z',
      integrityHash: 'sha256:proposal',
    });

    expect(candidate).toMatchObject({
      operationKind: 'placement-proposal',
      status: 'blocked',
      sourceApplyAllowed: false,
      placementProvenance: {
        previewSemantics: 'proposal-only',
        acceptedPreviewEvidence: { state: 'not-applied-proposal', operationIds: [] },
      },
    });
    expect(candidate.guardrailChecks).toContain('proposal-only-no-dom-mutation');
  });

  it('preserves token-reference metadata as approval-gated source candidates', () => {
    const operation: PreviewOperation = {
      id: 'runtime-token-surface-0',
      kind: 'css-variable',
      nodeId: 'runtime-risk-overview',
      selector: "[data-component='runtime-risk-overview']",
      property: '--runtime-overview-surface',
      value: '#fafbfd',
      sourceBinding: {
        kind: 'token-reference',
        targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        tokenPath: 'surface.panel',
        approvalRequired: true,
      },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-runtime-token-surface-0',
      nodeId: 'runtime-risk-overview',
      operationKind: 'css-variable',
      property: '--runtime-overview-surface',
      value: '#fafbfd',
      targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
      sourceAdapter: 'token-reference',
      tokenPath: 'surface.panel',
      guardrailLevel: 'token-reference',
      sourceRisk: 'medium',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('token-reference-preserved');
    expect(candidate.guardrailChecks).toContain('source-approval-required');
  });

  it('keeps structural proposals blocked until coordinator source approval exists', () => {
    const operation: PreviewOperation = {
      id: 'selected-detail-remove-action',
      kind: 'attribute-toggle',
      nodeId: 'selected-module-detail',
      selector: "[data-component='selected-module-detail'] [data-slot='detail-action']",
      property: 'data-design-structural-proposal',
      value: 'remove',
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      operationKind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'remove',
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('structural-change-reviewed');
    expect(candidate.guardrailChecks).toContain('coordinator-approval-required');
  });

  it('keeps edit movement strategy and layout context on layout source candidates', () => {
    const operation: PreviewOperation = {
      id: 'edit-move-card-title',
      kind: 'inline-style',
      nodeId: 'selected-module-detail',
      selector: "[data-component='selected-module-detail'] [data-slot='title']",
      property: 'transform',
      value: 'translate(24px, 8px)',
      editMetadata: {
        strategy: 'visual-offset-preview',
        layoutContext: {
          parentDisplay: 'flex',
          parentPosition: 'static',
          targetDisplay: 'block',
          targetPosition: 'static',
        },
      },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-edit-move-card-title',
      operationKind: 'inline-style',
      property: 'transform',
      value: 'translate(24px, 8px)',
      sourceAdapter: 'layout-edit',
      editStrategy: 'visual-offset-preview',
      editPatchIntent: {
        schemaVersion: 'design-editor/edit-operation-source-intent/v1',
        family: 'css-layout',
        requiredApproval: 'responsive-source-contract',
        sourceApplyAllowed: false,
        writesSource: false,
      },
      guardrailLevel: 'responsive-layout-review',
      sourceRisk: 'high',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(candidate.layoutContextSummary).toContain('parent:flex');
    expect(candidate.reason).toContain('visual-offset-preview');
  });

  it('blocks text replacement previews until runtime data mapping is approved', () => {
    const operation: PreviewOperation = {
      id: 'edit-text-replace-title',
      kind: 'text-content',
      nodeId: 'selected-module-detail',
      selector: "[data-component='selected-module-detail'] [data-slot='title']",
      property: 'textContent',
      value: '새 모듈 제목',
      editMetadata: { strategy: 'text-replace' },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-edit-text-replace-title',
      operationKind: 'text-content',
      sourceAdapter: 'text-replace',
      editStrategy: 'text-replace',
      editPatchIntent: {
        family: 'jsx-text',
        requiredApproval: 'runtime-data-review',
        sourceApplyAllowed: false,
        writesSource: false,
      },
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('runtime-data-preserved');
  });

  it('blocks asset replacement previews until source ownership and imports are mapped', () => {
    const operation: PreviewOperation = {
      id: 'edit-image-replace-hero',
      kind: 'attribute-toggle',
      nodeId: 'runtime-risk-overview',
      selector: "[data-component='runtime-risk-overview'] img",
      property: 'src',
      value: 'https://example.com/preview.png',
      editMetadata: { strategy: 'asset-replace' },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-edit-image-replace-hero',
      operationKind: 'attribute-toggle',
      property: 'src',
      sourceAdapter: 'asset-replace',
      editStrategy: 'asset-replace',
      editPatchIntent: {
        family: 'jsx-asset',
        requiredApproval: 'runtime-data-review',
        sourceApplyAllowed: false,
        writesSource: false,
      },
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.reason).toContain('Asset replacement preview');
  });

  it('blocks icon replacement previews until icon ownership and component contracts are mapped', () => {
    const operation: PreviewOperation = {
      id: 'edit-icon-replace-action',
      kind: 'attribute-toggle',
      nodeId: 'runtime-risk-overview',
      selector: "[data-component='runtime-risk-overview'] [data-slot='action-icon']",
      property: 'data-design-icon-replacement',
      value: 'sparkles',
      editMetadata: { strategy: 'icon-replace' },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-edit-icon-replace-action',
      operationKind: 'attribute-toggle',
      property: 'data-design-icon-replacement',
      sourceAdapter: 'icon-replace',
      editStrategy: 'icon-replace',
      editPatchIntent: {
        family: 'jsx-icon',
        requiredApproval: 'runtime-data-review',
        sourceApplyAllowed: false,
        writesSource: false,
      },
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.reason).toContain('Icon replacement preview');
  });

  it('blocks component replacement previews until a registry-backed component contract is mapped', () => {
    const operation: PreviewOperation = {
      id: 'edit-component-replace-panel',
      kind: 'attribute-toggle',
      nodeId: 'runtime-risk-overview',
      selector: "[data-component='runtime-risk-overview']",
      property: 'data-design-component-replacement',
      value: 'RuntimeSignalCard',
      editMetadata: { strategy: 'component-replace' },
    };

    const candidate = sourceCandidateFromOperation(operation);

    expect(candidate).toMatchObject({
      id: 'candidate-edit-component-replace-panel',
      operationKind: 'attribute-toggle',
      property: 'data-design-component-replacement',
      sourceAdapter: 'component-replace',
      editStrategy: 'component-replace',
      editPatchIntent: {
        family: 'jsx-component',
        requiredApproval: 'coordinator-structural-review',
        sourceApplyAllowed: false,
        writesSource: false,
      },
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.reason).toContain('Component replacement preview');
  });
});

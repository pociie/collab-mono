import type { PreviewOperation } from '../preview/previewMessages';

export type SourceGuardrailLevel =
  | 'safe-css-variable'
  | 'token-reference'
  | 'responsive-layout-review'
  | 'structural-review'
  | 'blocked';
export type SourceRisk = 'low' | 'medium' | 'high';

export type SourceGuardrailDecision = {
  guardrailLevel: SourceGuardrailLevel;
  sourceRisk: SourceRisk;
  guardrailChecks: string[];
};

export function guardrailForPreviewOperation(operation: PreviewOperation): SourceGuardrailDecision {
  if (operation.sourceBinding?.kind === 'token-reference') {
    return {
      guardrailLevel: 'token-reference',
      sourceRisk: 'medium',
      guardrailChecks: [
        'preview-review-accepted',
        'token-reference-preserved',
        'source-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'css-variable' && isResponsiveLayoutVariable(operation.property)) {
    return {
      guardrailLevel: 'responsive-layout-review',
      sourceRisk: 'medium',
      guardrailChecks: [
        'preview-review-accepted',
        'responsive-layout-reviewed',
        'source-mapping-required',
        'source-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'css-variable' && operation.property?.startsWith('--')) {
    return {
      guardrailLevel: 'safe-css-variable',
      sourceRisk: 'low',
      guardrailChecks: [
        'preview-review-accepted',
        'css-variable-allowlisted',
        'source-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (
    operation.kind === 'inline-style' &&
    (isResponsiveLayoutProperty(operation.property) ||
      operation.editMetadata?.strategy === 'preview-only' ||
      operation.editMetadata?.strategy === 'visual-offset-preview')
  ) {
    return {
      guardrailLevel: 'responsive-layout-review',
      sourceRisk:
        operation.editMetadata?.strategy === 'preview-only' ||
        operation.editMetadata?.strategy === 'visual-offset-preview'
          ? 'high'
          : 'medium',
      guardrailChecks: [
        'preview-review-accepted',
        'responsive-layout-reviewed',
        'source-mapping-required',
        'source-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'inline-style' && operation.property === 'display') {
    return {
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'structural-change-reviewed',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (
    operation.kind === 'text-content' ||
    operation.editMetadata?.strategy === 'text-replace' ||
    operation.editMetadata?.strategy === 'asset-replace' ||
    operation.editMetadata?.strategy === 'icon-replace' ||
    operation.editMetadata?.strategy === 'component-replace'
  ) {
    return {
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'structural-change-reviewed',
        'replacement-source-mapping-required',
        'runtime-data-preserved',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (
    operation.kind === 'attribute-toggle' &&
    operation.property === 'data-design-structural-proposal'
  ) {
    return {
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'structural-change-reviewed',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'attribute-toggle' && operation.property === 'data-layer-order') {
    return {
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'structural-change-reviewed',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'attribute-toggle' && isComponentPropertyAttribute(operation.property)) {
    return {
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'structural-change-reviewed',
        'component-property-source-mapping-required',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (operation.kind === 'attribute-toggle' && operation.property === 'data-preview-state') {
    return {
      guardrailLevel: 'blocked',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'interaction-state-source-mapping-required',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  if (
    operation.kind === 'attribute-toggle' &&
    (operation.property === 'data-stroke-position' ||
      operation.property === 'data-stroke-join' ||
      operation.property === 'data-stroke-cap')
  ) {
    return {
      guardrailLevel: 'blocked',
      sourceRisk: 'high',
      guardrailChecks: [
        'preview-review-accepted',
        'vector-stroke-source-mapping-required',
        'source-mapping-required',
        'coordinator-approval-required',
        'dynamic-data-preserved',
      ],
    };
  }

  return {
    guardrailLevel: 'blocked',
    sourceRisk: 'high',
    guardrailChecks: [
      'preview-review-accepted',
      'source-mapping-required',
      'coordinator-approval-required',
      'dynamic-data-preserved',
    ],
  };
}

function isComponentPropertyAttribute(property?: string) {
  return (
    property === 'data-density' ||
    property === 'data-component-tone' ||
    property === 'data-hide-rank' ||
    property === 'data-emphasize-selection'
  );
}

function isResponsiveLayoutProperty(property?: string) {
  return (
    property === 'width' ||
    property === 'height' ||
    property === 'transform' ||
    property === 'min-width' ||
    property === 'max-height' ||
    property === 'maxHeight'
  );
}

function isResponsiveLayoutVariable(property?: string) {
  return (
    property === '--module-panel-offset-x' ||
    property === '--module-panel-offset-y' ||
    property === '--module-panel-rotation'
  );
}

import type { SourcePatchCandidate } from './sourceCandidateModel';

export type EditOperationPatchFamily =
  | 'css-layout'
  | 'jsx-text'
  | 'jsx-asset'
  | 'jsx-icon'
  | 'jsx-component'
  | 'jsx-structure'
  | 'preview-only';

export type EditOperationSourceIntent = {
  schemaVersion: 'design-editor/edit-operation-source-intent/v1';
  candidateId: string;
  family: EditOperationPatchFamily;
  strategy?: SourcePatchCandidate['editStrategy'];
  targetFile?: string;
  targetSelector: string;
  exactPatchRequired: true;
  sourceApplyAllowed: false;
  writesSource: false;
  requiredApproval:
    | 'responsive-source-contract'
    | 'coordinator-structural-review'
    | 'runtime-data-review';
  sourcePatchBoundary: string;
};

export function editOperationSourceIntentFromCandidate(
  candidate: SourcePatchCandidate,
): EditOperationSourceIntent | undefined {
  if (candidate.sourceAdapter === 'layout-edit') {
    return sourceIntent(candidate, {
      family: 'css-layout',
      requiredApproval: 'responsive-source-contract',
      sourcePatchBoundary:
        'Map the visual layout edit to a responsive CSS variable, rule, or component style contract before any source apply.',
    });
  }

  if (candidate.sourceAdapter === 'text-replace') {
    return sourceIntent(candidate, {
      family: 'jsx-text',
      requiredApproval: 'runtime-data-review',
      sourcePatchBoundary:
        'Map the replacement to static copy or a component contract while proving runtime data expressions are preserved.',
    });
  }

  if (candidate.sourceAdapter === 'asset-replace') {
    return sourceIntent(candidate, {
      family: 'jsx-asset',
      requiredApproval: 'runtime-data-review',
      sourcePatchBoundary:
        'Map the asset replacement to an owned import, public asset, or component prop before any source apply.',
    });
  }

  if (candidate.sourceAdapter === 'icon-replace') {
    return sourceIntent(candidate, {
      family: 'jsx-icon',
      requiredApproval: 'runtime-data-review',
      sourcePatchBoundary:
        'Map the icon replacement to an owned icon import, token, or component prop before any source apply.',
    });
  }

  if (candidate.sourceAdapter === 'component-replace') {
    return sourceIntent(candidate, {
      family: 'jsx-component',
      requiredApproval: 'coordinator-structural-review',
      sourcePatchBoundary:
        'Map the component replacement to a registered component contract with compatible props before any source apply.',
    });
  }

  if (
    candidate.sourceAdapter === 'structural-preview' ||
    candidate.editStrategy === 'structural-delete-proposal' ||
    candidate.property === 'data-design-structural-proposal'
  ) {
    return sourceIntent(candidate, {
      family: 'jsx-structure',
      requiredApproval: 'coordinator-structural-review',
      sourcePatchBoundary:
        'Map the structural preview intent to an explicit JSX/component contract patch with a revert snippet.',
    });
  }

  if (
    candidate.editStrategy === 'preview-only' ||
    candidate.editStrategy === 'visual-offset-preview'
  ) {
    return sourceIntent(candidate, {
      family: 'preview-only',
      requiredApproval: 'coordinator-structural-review',
      sourcePatchBoundary:
        candidate.editStrategy === 'visual-offset-preview'
          ? 'Keep this transform as visual offset evidence only; derive a responsive layout placement contract before any source apply.'
          : 'Keep this edit as preview evidence until a surface-specific source contract is approved.',
    });
  }

  return undefined;
}

function sourceIntent(
  candidate: SourcePatchCandidate,
  intent: Pick<EditOperationSourceIntent, 'family' | 'requiredApproval' | 'sourcePatchBoundary'>,
): EditOperationSourceIntent {
  return {
    schemaVersion: 'design-editor/edit-operation-source-intent/v1',
    candidateId: candidate.id,
    family: intent.family,
    strategy: candidate.editStrategy,
    targetFile: candidate.targetFile,
    targetSelector: candidate.targetSelector,
    exactPatchRequired: true,
    sourceApplyAllowed: false,
    writesSource: false,
    requiredApproval: intent.requiredApproval,
    sourcePatchBoundary: intent.sourcePatchBoundary,
  };
}

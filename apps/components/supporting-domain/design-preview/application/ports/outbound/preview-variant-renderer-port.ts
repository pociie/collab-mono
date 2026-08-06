import type {
  PreviewComponentRecipeCatalogEntry,
  PreviewExecutableVariantPlacement,
  PreviewPlacementApplyResult,
  PreviewPlacementReport,
  PreviewPlacementResetInput,
  PreviewPlacementResetResult,
  PreviewVariantPlacement,
  PreviewSha256,
} from '../../../domain/preview-recipe/index.js';
import type { PreviewComponentRecipeExecutionReceipt } from '../../../domain/preview-recipe/index.js';

export type PreviewRendererBaselineReceipt = {
  baselineId: string;
  stateHash: PreviewSha256;
  rendererStateRevision: number;
};

export type PreviewRendererBaselineRestoreResult = {
  restored: boolean;
  rendererStateRevision: number;
  activeRecipeReceipt?: PreviewComponentRecipeExecutionReceipt;
};

export type PreviewVariantRendererPort = {
  listComponentRecipes(): PreviewComponentRecipeCatalogEntry[];
  verifyCandidateHash(input: { candidateHash: PreviewSha256; canonicalKey: string }): boolean;
  reportPlacement(input: PreviewVariantPlacement): PreviewPlacementReport;
};

export type PreviewExecutableVariantRendererPort = PreviewVariantRendererPort & {
  rendererStateRevision(): number;
  applyPlacement(input: PreviewExecutableVariantPlacement): PreviewPlacementApplyResult;
  resetPlacement(input: PreviewPlacementResetInput): PreviewPlacementResetResult;
};

export type PreviewBaselineAwareVariantRendererPort = PreviewExecutableVariantRendererPort & {
  captureBaseline(): PreviewRendererBaselineReceipt;
  restoreBaseline(receipt: PreviewRendererBaselineReceipt): PreviewRendererBaselineRestoreResult;
  releaseBaseline(baselineId: string): boolean;
};

export function isPreviewExecutableVariantRendererPort(
  value: PreviewVariantRendererPort,
): value is PreviewExecutableVariantRendererPort {
  const candidate = value as Partial<PreviewExecutableVariantRendererPort>;
  return (
    typeof candidate.rendererStateRevision === 'function' &&
    typeof candidate.applyPlacement === 'function' &&
    typeof candidate.resetPlacement === 'function'
  );
}

export function isPreviewBaselineAwareVariantRendererPort(
  value: PreviewVariantRendererPort,
): value is PreviewBaselineAwareVariantRendererPort {
  if (!isPreviewExecutableVariantRendererPort(value)) return false;
  const candidate = value as Partial<PreviewBaselineAwareVariantRendererPort>;
  return (
    typeof candidate.captureBaseline === 'function' &&
    typeof candidate.restoreBaseline === 'function' &&
    typeof candidate.releaseBaseline === 'function'
  );
}
